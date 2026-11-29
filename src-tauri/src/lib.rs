mod cli;
mod commands;
mod github;
mod models;
mod persistence;

use std::sync::atomic::Ordering;

use tauri::Manager;

use commands::{
    add_account, add_repository, cancel_sign_in, cancel_upload, check_gh_cli, clear_history, create_repository,
    delete_asset, delete_release, ensure_release, file_info, generate_checksum,
    get_accounts, get_client_id, get_history, get_rate_limit, get_settings, install_gh_cli, list_releases,
    list_repositories, login_with_token, record_history, remove_account, remove_history,
    save_settings, search_files, set_client_id, start_device_login, update_release, upload_asset,
    AppState,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            check_gh_cli,
            install_gh_cli,
            login_with_token,
            start_device_login,
            cancel_sign_in,
            list_repositories,
            list_releases,
            ensure_release,
            update_release,
            delete_release,
            upload_asset,
            cancel_upload,
            add_repository,
            create_repository,
            delete_asset,
            generate_checksum,
            file_info,
            search_files,
            get_rate_limit,
            get_settings,
            save_settings,
            get_accounts,
            add_account,
            remove_account,
            get_history,
            record_history,
            remove_history,
            clear_history,
            get_client_id,
            set_client_id
        ])
        .setup(|app| {
            let settings = persistence::load_settings(app.handle());
            app.state::<AppState>()
                .speed_limit_bps
                .store(settings.effective_speed_limit(), Ordering::Relaxed);
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Release Uploader");
}
