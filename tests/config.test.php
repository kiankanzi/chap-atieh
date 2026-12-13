<?php
/* Settings for the local test site only (tests/README.md). Fake SMS key and a throw-away database: never use on the real host. */
return [
    'db' => ['host' => 'localhost', 'port' => 3306, 'name' => 'atieh_test', 'user' => 'atieh', 'pass' => 'local-test-only'],
    'sms' => ['driver' => 'smsir', 'api_key' => 'test-key-123', 'template_id' => 123456, 'parameter' => 'CODE', 'base_url' => 'http://127.0.0.1:8799'],
    'staff' => ['09120000001' => 'admin', '9120000002' => 'sales', '09120000003' => 'designer', '09120000004' => 'content'],
    'setup_key' => 'check-me',
    'otp' => ['wait' => 10],
    'uploads' => ['max_mb' => 30, 'dir' => '/var/tmp/atieh-storage'],
    'notify' => ['staff_phones' => ['09120000002'], 'new_request_template' => 777001, 'customer_template' => 777002, 'submitted_template' => 777003],
];
