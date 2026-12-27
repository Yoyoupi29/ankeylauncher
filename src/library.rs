use serde::{Deserialize, Serialize};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::process::Command;

/// One program in the launcher list.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Entry {
    pub name: String,
    /// The folder the user picked.
    pub folder: PathBuf,
    /// The .exe file to start.
    pub exe: PathBuf,
}

/// Where the list of programs is stored.
pub fn library_path() -> PathBuf {
    if cfg!(windows) {
        if let Some(appdata) = std::env::var_os("APPDATA") {
            return PathBuf::from(appdata).join("ankeylauncher").join("library.json");
        }
    } else {
        if let Some(xdg) = std::env::var_os("XDG_CONFIG_HOME") {
            return PathBuf::from(xdg).join("ankeylauncher").join("library.json");
        }
        if let Some(home) = std::env::var_os("HOME") {
            return PathBuf::from(home).join(".config").join("ankeylauncher").join("library.json");
        }
    }
    PathBuf::from("ankeylauncher-library.json")
}

pub fn load(path: &Path) -> io::Result<Vec<Entry>> {
    let text = fs::read_to_string(path)?;
    serde_json::from_str(&text).map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e))
}

pub fn save(path: &Path, entries: &[Entry]) -> io::Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let text = serde_json::to_string_pretty(entries)
        .map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e))?;
    fs::write(path, text)
}

/// The name shown in the launcher before the user changes it.
pub fn default_name(exe: &Path) -> String {
    exe.file_stem()
        .and_then(|s| s.to_str())
        .filter(|s| !s.is_empty())
        .unwrap_or("App")
        .to_string()
}

/// Start an .exe with its own folder as the working folder.
pub fn launch(exe: &Path) -> io::Result<()> {
    let dir = exe.parent().filter(|p| !p.as_os_str().is_empty()).unwrap_or(Path::new("."));
    Command::new(exe).current_dir(dir).spawn().map(|_| ())
}

pub fn is_exe(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| e.eq_ignore_ascii_case("exe"))
}

const MAX_DEPTH: usize = 3;
const MAX_RESULTS: usize = 500;

/// Find .exe files in a folder and its subfolders.
/// Files near the top come first, so the main program is easy to spot.
pub fn find_exes(folder: &Path) -> Vec<PathBuf> {
    let mut out = Vec::new();
    walk(folder, 0, &mut out);
    out.sort_by(|a, b| {
        let depth = |p: &PathBuf| {
            p.strip_prefix(folder)
                .map(|rel| rel.components().count())
                .unwrap_or(usize::MAX)
        };
        depth(a)
            .cmp(&depth(b))
            .then_with(|| a.as_os_str().len().cmp(&b.as_os_str().len()))
            .then_with(|| a.cmp(b))
    });
    out
}

fn walk(dir: &Path, depth: usize, out: &mut Vec<PathBuf>) {
    if depth > MAX_DEPTH || out.len() >= MAX_RESULTS {
        return;
    }
    let Ok(read) = fs::read_dir(dir) else {
        return;
    };
    let mut children: Vec<PathBuf> = read.filter_map(|e| e.ok()).map(|e| e.path()).collect();
    children.sort();
    for path in children {
        if out.len() >= MAX_RESULTS {
            return;
        }
        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if name.starts_with('.') {
            continue;
        }
        if path.is_dir() {
            if !path.is_symlink() {
                walk(&path, depth + 1, out);
            }
        } else if is_exe(&path) {
            out.push(path);
        }
    }
}

/// Subfolders of a folder, visible ones only, sorted by name.
pub fn list_dirs(dir: &Path) -> io::Result<Vec<PathBuf>> {
    let mut dirs: Vec<PathBuf> = fs::read_dir(dir)?
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| p.is_dir())
        .filter(|p| {
            p.file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| !n.starts_with('.'))
        })
        .collect();
    dirs.sort();
    Ok(dirs)
}

/// Top-level folders to start browsing from.
#[cfg(windows)]
pub fn roots() -> Vec<PathBuf> {
    (b'C'..=b'Z')
        .map(|letter| PathBuf::from(format!("{}:\\", letter as char)))
        .filter(|p| p.is_dir())
        .collect()
}

#[cfg(not(windows))]
pub fn roots() -> Vec<PathBuf> {
    vec![PathBuf::from("/")]
}

/// Folder shown first when the user picks a folder.
pub fn start_dir() -> PathBuf {
    let home = if cfg!(windows) {
        std::env::var_os("USERPROFILE")
    } else {
        std::env::var_os("HOME")
    };
    home.map(PathBuf::from)
        .filter(|p| p.is_dir())
        .or_else(|| roots().into_iter().next())
        .unwrap_or_else(|| PathBuf::from("."))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_dir(tag: &str) -> PathBuf {
        let n = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("ankeylauncher-{tag}-{n}"));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn finds_exe_files_shallow_first() {
        let root = temp_dir("scan");
        fs::create_dir_all(root.join("bin/x64")).unwrap();
        fs::create_dir_all(root.join(".hidden")).unwrap();
        fs::write(root.join("game.exe"), "").unwrap();
        fs::write(root.join("TOOL.EXE"), "").unwrap();
        fs::write(root.join("readme.txt"), "").unwrap();
        fs::write(root.join("bin/x64/game.exe"), "").unwrap();
        fs::write(root.join(".hidden/secret.exe"), "").unwrap();

        let exes = find_exes(&root);
        let rel: Vec<PathBuf> = exes
            .iter()
            .map(|p| p.strip_prefix(&root).unwrap().to_path_buf())
            .collect();
        assert_eq!(
            rel,
            vec![
                PathBuf::from("TOOL.EXE"),
                PathBuf::from("game.exe"),
                PathBuf::from("bin/x64/game.exe"),
            ]
        );
        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn lists_only_visible_subfolders() {
        let root = temp_dir("dirs");
        fs::create_dir_all(root.join("b")).unwrap();
        fs::create_dir_all(root.join("a")).unwrap();
        fs::create_dir_all(root.join(".git")).unwrap();
        fs::write(root.join("file.txt"), "").unwrap();

        let names: Vec<String> = list_dirs(&root)
            .unwrap()
            .iter()
            .map(|p| p.file_name().unwrap().to_string_lossy().into_owned())
            .collect();
        assert_eq!(names, vec!["a", "b"]);
        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn saves_and_loads_the_library() {
        let root = temp_dir("lib");
        let path = root.join("nested/library.json");
        let entries = vec![Entry {
            name: "My Game".into(),
            folder: root.join("MyGame"),
            exe: root.join("MyGame/MyGame.exe"),
        }];
        save(&path, &entries).unwrap();
        assert_eq!(load(&path).unwrap(), entries);
        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn default_name_is_the_file_stem() {
        assert_eq!(default_name(Path::new("/games/Hades/Hades.exe")), "Hades");
        assert_eq!(default_name(Path::new("game.exe")), "game");
    }

    #[cfg(unix)]
    #[test]
    fn launches_a_program() {
        assert!(launch(Path::new("/bin/true")).is_ok());
    }
}
