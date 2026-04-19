-- Mock UIDAI seed dataset for voting subsystem
-- IMPORTANT:
-- Set `app.app_salt` to match your APP_SALT before running this script:
--   SET app.app_salt = 'your_app_salt_here';
--
-- If app.app_salt is not set, script falls back to 'dev_demo_salt_change_me'.
-- Use the same APP_SALT in the backend to make demo identities resolvable.

WITH seed_data(aadhaar, age_range, gender, constituency_id) AS (
  VALUES
    ('033223646986', '18-25', 'female', 1),
    ('549330913601', '26-35', 'male', 2),
    ('995641782185', '36-50', 'female', 3),
    ('225742019570', '51-65', 'male', 4),
    ('564629869473', '65+', 'other', 5),
    ('245494108307', '18-25', 'male', 6),
    ('312932924491', '26-35', 'female', 7),
    ('689650471008', '36-50', 'other', 8),
    ('359229698811', '51-65', 'female', 9),
    ('857653625369', '65+', 'male', 10),
    ('839633241861', '18-25', 'female', 11),
    ('373140006667', '26-35', 'male', 12),
    ('670365370252', '36-50', 'female', 13),
    ('018168230966', '51-65', 'other', 14),
    ('511336013734', '65+', 'male', 15),
    ('472603162611', '18-25', 'female', 16),
    ('189573390412', '26-35', 'other', 17),
    ('547946787768', '36-50', 'male', 18),
    ('965334320023', '51-65', 'female', 19),
    ('433100406182', '65+', 'other', 20),
    ('089947895159', '18-25', 'male', 21),
    ('034840888479', '26-35', 'female', 22),
    ('299964494029', '36-50', 'male', 23),
    ('940340393489', '51-65', 'female', 24),
    ('216143335265', '65+', 'other', 25),
    ('081122021233', '18-25', 'female', 26),
    ('712891518690', '26-35', 'male', 27),
    ('789742144370', '36-50', 'other', 28),
    ('735340779844', '51-65', 'male', 29),
    ('115238767436', '65+', 'female', 30),
    ('390444222129', '18-25', 'other', 31),
    ('891427088273', '26-35', 'female', 32),
    ('133867707151', '36-50', 'male', 33),
    ('305796149588', '51-65', 'other', 34),
    ('506653625321', '65+', 'female', 35),
    ('819846755912', '18-25', 'male', 36),
    ('121145672654', '26-35', 'female', 37),
    ('625264685140', '36-50', 'male', 38),
    ('233630692906', '51-65', 'female', 39),
    ('551698289210', '65+', 'other', 40),
    ('911601223869', '18-25', 'female', 41),
    ('325343449877', '26-35', 'male', 42),
    ('986971181850', '36-50', 'other', 43),
    ('271534360171', '51-65', 'female', 44),
    ('058788564662', '65+', 'male', 45),
    ('108613572915', '18-25', 'other', 46),
    ('273695447155', '26-35', 'female', 47),
    ('680487395031', '36-50', 'male', 48),
    ('297217202681', '51-65', 'other', 49),
    ('386039198379', '65+', 'female', 50)
)
INSERT INTO mock_uidai_registry (aadhaar_hash, age_range, gender, constituency_id)
SELECT
  encode(
    digest(
      aadhaar || COALESCE(current_setting('app.app_salt', true), 'dev_demo_salt_change_me'),
      'sha256'
    ),
    'hex'
  ) AS aadhaar_hash,
  age_range,
  gender,
  constituency_id
FROM seed_data
ON CONFLICT (aadhaar_hash) DO NOTHING;
