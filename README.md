# Johnrex CRUD

A PHP and MySQL contact manager. GitHub stores the source code; a PHP host such as InfinityFree runs the live website and its database. **GitHub Pages cannot run PHP or connect this app to MySQL.**

## Run locally with XAMPP

1. Start **MySQL** in the XAMPP Control Panel.
2. In `http://localhost/phpmyadmin/`, create a database named `johnrex_crud`, select it, and import `database.sql`.
3. In a terminal, start PHP's local server from this folder:

   ```powershell
   C:\xampp\php\php.exe -S 127.0.0.1:8000 -t C:\student\htdocs\croud
   ```

4. Open `http://127.0.0.1:8000/index.php`.

The local defaults are database `johnrex_crud`, MySQL user `root`, and an empty password. To use other credentials, set `DB_HOST`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`, or create a private `config.local.php` from `config.local.example.php`. **Never commit real database credentials.**

## Publish with a PHP host

1. Create a PHP/MySQL hosting account and a site/subdomain in the hosting control panel.
2. Create a MySQL database and user in that control panel, and note the database host, name, username, and password. Hosting providers often assign a database hostname and prefix to the database name and username; use the exact values they show.
3. Open the host's phpMyAdmin, select the newly created database, and import `database.sql`.
4. Create `config.local.php` on the host by copying `config.local.example.php`. Replace the placeholders with the database details from the control panel. Do not upload or commit a file containing real credentials to GitHub.
5. Upload the project files and folders (`index.php`, `api.php`, `database.php`, `css/`, `js/`) to the host's website root using its file manager or FTP. Do not upload `.git/` or local credentials.
6. Open the website URL assigned by the host. Test adding, editing, and deleting a contact.

The public GitHub repository is for source code and version history. It does not host this PHP/MySQL application; the hosting provider serves the website.
