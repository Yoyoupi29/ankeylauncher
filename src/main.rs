#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod library;

use eframe::egui;
use library::{Entry, find_exes, list_dirs};
use std::path::PathBuf;

const ERROR_COLOR: egui::Color32 = egui::Color32::from_rgb(240, 110, 110);
const OK_COLOR: egui::Color32 = egui::Color32::from_rgb(120, 205, 130);

fn main() -> eframe::Result {
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([760.0, 520.0])
            .with_min_inner_size([540.0, 360.0]),
        ..Default::default()
    };
    eframe::run_native(
        "Ankey Launcher",
        options,
        Box::new(|cc| Ok(Box::new(App::new(cc)))),
    )
}

struct Status {
    text: String,
    error: bool,
}

/// The folder picker dialog.
struct Picker {
    cwd: Option<PathBuf>,
    dirs: Vec<PathBuf>,
    error: Option<String>,
}

impl Picker {
    fn new(start: PathBuf) -> Self {
        let mut picker = Picker {
            cwd: Some(start),
            dirs: Vec::new(),
            error: None,
        };
        picker.refresh();
        picker
    }

    fn refresh(&mut self) {
        self.dirs.clear();
        self.error = None;
        if let Some(cwd) = &self.cwd {
            match list_dirs(cwd) {
                Ok(dirs) => self.dirs = dirs,
                Err(e) => self.error = Some(format!("Cannot read this folder: {e}")),
            }
        }
    }

    fn go(&mut self, path: PathBuf) {
        self.cwd = Some(path);
        self.refresh();
    }
}

/// The dialog that shows the .exe files found in the picked folder.
struct AddState {
    folder: PathBuf,
    exes: Vec<PathBuf>,
    selected: Option<usize>,
    name: String,
}

enum Action {
    Launch(usize),
    Remove(usize),
}

struct App {
    entries: Vec<Entry>,
    lib_path: PathBuf,
    status: Option<Status>,
    picker: Option<Picker>,
    adding: Option<AddState>,
}

impl App {
    fn new(_cc: &eframe::CreationContext<'_>) -> Self {
        let lib_path = library::library_path();
        let mut app = App {
            entries: Vec::new(),
            lib_path,
            status: None,
            picker: None,
            adding: None,
        };
        if app.lib_path.is_file() {
            match library::load(&app.lib_path) {
                Ok(entries) => app.entries = entries,
                Err(e) => app.error(format!("Could not read the library file: {e}")),
            }
        }
        app
    }

    fn info(&mut self, text: impl Into<String>) {
        self.status = Some(Status {
            text: text.into(),
            error: false,
        });
    }

    fn error(&mut self, text: impl Into<String>) {
        self.status = Some(Status {
            text: text.into(),
            error: true,
        });
    }

    fn persist(&mut self) {
        if let Err(e) = library::save(&self.lib_path, &self.entries) {
            self.error(format!("Could not save the library: {e}"));
        }
    }

    fn open_add(&mut self, folder: PathBuf) {
        let exes = find_exes(&folder);
        self.adding = Some(AddState {
            folder,
            exes,
            selected: None,
            name: String::new(),
        });
    }

    fn commit_add(&mut self, add: AddState, exe: PathBuf) {
        if self.entries.iter().any(|e| e.exe == exe) {
            self.error("That .exe file is already in the library.");
            return;
        }
        let typed = add.name.trim();
        let name = if typed.is_empty() {
            library::default_name(&exe)
        } else {
            typed.to_string()
        };
        self.entries.push(Entry {
            name: name.clone(),
            folder: add.folder,
            exe,
        });
        self.status = None;
        self.persist();
        if self.status.is_none() {
            self.info(format!("Added {name}"));
        }
    }

    fn picker_window(&mut self, ctx: &egui::Context) {
        let Some(mut picker) = self.picker.take() else {
            return;
        };
        let mut open = true;
        let mut nav: Option<PathBuf> = None;
        let mut chosen = false;
        let mut cancelled = false;
        let roots = library::roots();

        egui::Window::new("Choose a folder")
            .open(&mut open)
            .collapsible(false)
            .resizable(true)
            .default_width(500.0)
            .anchor(egui::Align2::CENTER_CENTER, [0.0, 0.0])
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    if ui
                        .add_enabled(picker.cwd.is_some(), egui::Button::new("Up"))
                        .clicked()
                    {
                        if let Some(parent) = picker.cwd.as_ref().and_then(|c| c.parent()) {
                            nav = Some(parent.to_path_buf());
                        }
                    }
                    if ui.button("Home").clicked() {
                        nav = Some(library::start_dir());
                    }
                });
                if roots.len() > 1 {
                    ui.horizontal_wrapped(|ui| {
                        ui.weak("Drives:");
                        for root in &roots {
                            if ui.button(root.display().to_string()).clicked() {
                                nav = Some(root.clone());
                            }
                        }
                    });
                }
                let here = picker
                    .cwd
                    .as_ref()
                    .map(|p| p.display().to_string())
                    .unwrap_or_else(|| "This PC".to_string());
                ui.horizontal_wrapped(|ui| {
                    ui.weak("Folder:");
                    ui.strong(here);
                });
                ui.separator();
                if let Some(err) = &picker.error {
                    ui.colored_label(ERROR_COLOR, err.as_str());
                }
                egui::ScrollArea::vertical()
                    .max_height(240.0)
                    .auto_shrink([false, true])
                    .show(ui, |ui| {
                        if picker.dirs.is_empty() {
                            ui.weak("No subfolders.");
                        } else {
                            for dir in &picker.dirs {
                                if let Some(name) = dir.file_name().and_then(|n| n.to_str()) {
                                    if ui.selectable_label(false, name).clicked() {
                                        nav = Some(dir.clone());
                                    }
                                }
                            }
                        }
                    });
                ui.separator();
                ui.horizontal(|ui| {
                    if ui
                        .add_enabled(picker.cwd.is_some(), egui::Button::new("Use this folder"))
                        .clicked()
                    {
                        chosen = true;
                    }
                    if ui.button("Cancel").clicked() {
                        cancelled = true;
                    }
                });
            });

        if let Some(path) = nav {
            picker.go(path);
        }
        if chosen {
            if let Some(folder) = picker.cwd.clone() {
                self.open_add(folder);
            }
        } else if open && !cancelled {
            self.picker = Some(picker);
        }
    }

    fn add_window(&mut self, ctx: &egui::Context) {
        let Some(mut add) = self.adding.take() else {
            return;
        };
        let mut open = true;
        let mut confirm = false;
        let mut cancelled = false;
        let prev_selected = add.selected;

        egui::Window::new("Add app")
            .open(&mut open)
            .collapsible(false)
            .resizable(true)
            .default_width(480.0)
            .anchor(egui::Align2::CENTER_CENTER, [0.0, 0.0])
            .show(ctx, |ui| {
                ui.horizontal_wrapped(|ui| {
                    ui.weak("Folder:");
                    ui.strong(add.folder.display().to_string());
                });
                ui.separator();
                if add.exes.is_empty() {
                    ui.label("No .exe files were found in this folder.");
                    ui.label("Go back and pick the folder that holds the .exe file.");
                } else {
                    ui.label("Pick the .exe file to launch:");
                    egui::ScrollArea::vertical()
                        .max_height(220.0)
                        .auto_shrink([false, true])
                        .show(ui, |ui| {
                            for (i, exe) in add.exes.iter().enumerate() {
                                let rel = exe
                                    .strip_prefix(&add.folder)
                                    .unwrap_or(exe)
                                    .display()
                                    .to_string();
                                ui.selectable_value(&mut add.selected, Some(i), rel);
                            }
                        });
                    if add.selected != prev_selected {
                        add.name = add
                            .selected
                            .and_then(|i| add.exes.get(i))
                            .map(|p| library::default_name(p))
                            .unwrap_or_default();
                    }
                    ui.add_space(6.0);
                    ui.horizontal(|ui| {
                        ui.label("Name:");
                        ui.add(
                            egui::TextEdit::singleline(&mut add.name)
                                .desired_width(f32::INFINITY)
                                .hint_text("Name in the launcher"),
                        );
                    });
                    ui.add_space(6.0);
                }
                ui.horizontal(|ui| {
                    if ui
                        .add_enabled(add.selected.is_some(), egui::Button::new("Add to library"))
                        .clicked()
                    {
                        confirm = true;
                    }
                    if ui.button("Cancel").clicked() {
                        cancelled = true;
                    }
                });
            });

        if confirm {
            if let Some(exe) = add.selected.and_then(|i| add.exes.get(i)).cloned() {
                self.commit_add(add, exe);
                return;
            }
        }
        if open && !cancelled {
            self.adding = Some(add);
        }
    }
}

impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        let ctx = ui.ctx().clone();
        let mut open_picker = false;
        let mut pending: Option<Action> = None;

        egui::Panel::top("top").show(ui, |ui| {
            ui.add_space(8.0);
            ui.horizontal(|ui| {
                ui.heading("Ankey Launcher");
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    let can_add = self.picker.is_none() && self.adding.is_none();
                    if ui
                        .add_enabled(can_add, egui::Button::new("Add folder..."))
                        .clicked()
                    {
                        open_picker = true;
                    }
                });
            });
            ui.add_space(8.0);
        });

        if let Some(status) = &self.status {
            egui::Panel::bottom("status").show(ui, |ui| {
                ui.add_space(4.0);
                let color = if status.error { ERROR_COLOR } else { OK_COLOR };
                ui.colored_label(color, status.text.as_str());
                ui.add_space(4.0);
            });
        }

        egui::CentralPanel::default().show(ui, |ui| {
            if self.entries.is_empty() {
                ui.add_space(48.0);
                ui.vertical_centered(|ui| {
                    ui.strong("No apps yet.");
                    ui.label("Click \"Add folder...\" and pick the folder that holds the .exe file.");
                });
            } else {
                egui::ScrollArea::vertical()
                    .auto_shrink([false; 2])
                    .show(ui, |ui| {
                        for (i, entry) in self.entries.iter().enumerate() {
                            ui.group(|ui| {
                                ui.set_width(ui.available_width() - 4.0);
                                ui.horizontal(|ui| {
                                    ui.vertical(|ui| {
                                        ui.strong(entry.name.as_str());
                                        if entry.exe.is_file() {
                                            ui.small(entry.folder.display().to_string());
                                        } else {
                                            ui.colored_label(
                                                ERROR_COLOR,
                                                format!("Not found: {}", entry.exe.display()),
                                            );
                                        }
                                    });
                                    ui.with_layout(
                                        egui::Layout::right_to_left(egui::Align::Center),
                                        |ui| {
                                            if ui.button("Remove").clicked() {
                                                pending = Some(Action::Remove(i));
                                            }
                                            if ui
                                                .add_enabled(
                                                    entry.exe.is_file(),
                                                    egui::Button::new("Launch"),
                                                )
                                                .clicked()
                                            {
                                                pending = Some(Action::Launch(i));
                                            }
                                        },
                                    );
                                });
                            });
                            ui.add_space(4.0);
                        }
                    });
            }
        });

        if let Some(action) = pending {
            match action {
                Action::Launch(i) => {
                    let entry = self.entries[i].clone();
                    match library::launch(&entry.exe) {
                        Ok(()) => self.info(format!("Started {}", entry.name)),
                        Err(e) => self.error(format!("Could not start {}: {e}", entry.name)),
                    }
                }
                Action::Remove(i) => {
                    let entry = self.entries.remove(i);
                    self.status = None;
                    self.persist();
                    if self.status.is_none() {
                        self.info(format!("Removed {}", entry.name));
                    }
                }
            }
        }

        self.picker_window(&ctx);
        self.add_window(&ctx);
        if open_picker {
            self.picker = Some(Picker::new(library::start_dir()));
        }
    }
}
