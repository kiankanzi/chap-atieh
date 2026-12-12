-- چاپ آتیه — جدول‌های سرور. این فایل هنگام اولین اتصال خودکار اجرا می‌شود.

CREATE TABLE IF NOT EXISTS meta (
  k VARCHAR(40) NOT NULL PRIMARY KEY,
  v TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  phone VARCHAR(11) NOT NULL,
  first_name VARCHAR(60) NOT NULL DEFAULT '',
  last_name VARCHAR(60) NOT NULL DEFAULT '',
  gender VARCHAR(30) NOT NULL DEFAULT '',
  dob VARCHAR(10) NOT NULL DEFAULT '',
  email VARCHAR(120) NOT NULL DEFAULT '',
  company VARCHAR(120) NOT NULL DEFAULT '',
  city VARCHAR(60) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL DEFAULT '',
  role VARCHAR(20) NOT NULL DEFAULT 'customer',
  profile_done TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  last_login_at DATETIME NULL,
  UNIQUE KEY users_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS otp_codes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  phone VARCHAR(11) NOT NULL,
  code_hash CHAR(64) NOT NULL,
  ip VARCHAR(45) NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  used TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  KEY otp_phone (phone, created_at),
  KEY otp_ip (ip, created_at),
  KEY otp_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  ip VARCHAR(45) NOT NULL DEFAULT '',
  agent VARCHAR(255) NOT NULL DEFAULT '',
  KEY sessions_user (user_id),
  KEY sessions_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS logins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  at DATETIME NOT NULL,
  KEY logins_user (user_id, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- محتوای سایت که یک‌جا ویرایش می‌شود (settings، filters، samples، faqs، experts، clients)، به شکل JSON
CREATE TABLE IF NOT EXISTS docs (
  k VARCHAR(40) NOT NULL PRIMARY KEY,
  v LONGTEXT NOT NULL,
  updated_at DATETIME NOT NULL,
  updated_by INT UNSIGNED NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(40) NOT NULL PRIMARY KEY,
  pos INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  data LONGTEXT NOT NULL,
  updated_at DATETIME NOT NULL,
  KEY products_pos (pos)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS articles (
  id VARCHAR(40) NOT NULL PRIMARY KEY,
  published TINYINT(1) NOT NULL DEFAULT 0,
  published_at DATETIME NOT NULL,
  data LONGTEXT NOT NULL,
  updated_at DATETIME NOT NULL,
  KEY articles_date (published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- شماره درخواست‌ها از ۱۰۰۱ شروع می‌شود؛ کد پیگیری «AT-شماره» است
CREATE TABLE IF NOT EXISTS requests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  product_id VARCHAR(40) NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  for_designer TINYINT(1) NOT NULL DEFAULT 0,
  answers LONGTEXT NOT NULL,
  design LONGTEXT NOT NULL,
  quote TEXT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  KEY requests_user (user_id, id),
  KEY requests_status (status, updated_at),
  KEY requests_updated (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 AUTO_INCREMENT=1001;

CREATE TABLE IF NOT EXISTS request_events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  request_id INT UNSIGNED NOT NULL,
  at DATETIME NOT NULL,
  type VARCHAR(20) NOT NULL,
  by_user INT UNSIGNED NULL,
  status VARCHAR(20) NULL,
  body TEXT NULL,
  files TEXT NULL,
  KEY events_request (request_id, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notices (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  request_id INT UNSIGNED NULL,
  body VARCHAR(255) NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  KEY notices_user (user_id, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- فایل‌های مشتری؛ خود فایل با همین شناسه در پوشه خصوصی سرور نگه داشته می‌شود
CREATE TABLE IF NOT EXISTS files (
  id CHAR(32) NOT NULL PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  size BIGINT UNSIGNED NOT NULL,
  received BIGINT UNSIGNED NOT NULL DEFAULT 0,
  done TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  KEY files_user (user_id, created_at),
  KEY files_created (done, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS request_files (
  request_id INT UNSIGNED NOT NULL,
  file_id CHAR(32) NOT NULL,
  PRIMARY KEY (request_id, file_id),
  KEY request_files_file (file_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
