-- Seed: Delhi Constituencies
-- Description: Insert all 70 Delhi Assembly constituencies

INSERT INTO constituencies (id, name, district, mla_name, party, reserved, total_voters) VALUES
-- North Delhi
(1, 'Narela', 'North Delhi', 'Raj Karan Khatri', 'BJP', false, 180000),
(4, 'Adarsh Nagar', 'North Delhi', 'Raj Kumar Bhatia', 'BJP', false, 162000),
(5, 'Badli', 'North Delhi', 'Deepak Chaudhary', 'AAP', false, 175000),
(7, 'Bawana', 'North Delhi', 'Ravinder Indraj Singh', 'BJP', true, 191000),
(13, 'Rohini', 'North Delhi', 'Vijender Gupta', 'BJP', false, 210000),
(15, 'Shakur Basti', 'North Delhi', 'Karnail Singh', 'AAP', false, 148000),
(17, 'Wazirpur', 'North Delhi', 'Poonam Sharma', 'AAP', false, 155000),
(18, 'Model Town', 'North Delhi', 'Ashok Goel', 'BJP', false, 167000),

-- North West Delhi
(6, 'Rithala', 'North West Delhi', 'Kulwant Rana', 'BJP', false, 158000),
(8, 'Mundka', 'North West Delhi', 'Gajender Drall', 'BJP', false, 172000),
(9, 'Kirari', 'North West Delhi', 'Anil Jha Vats', 'AAP', false, 195000),
(10, 'Sultan Pur Majra', 'North West Delhi', 'Mukesh Kumar Ahlawat', 'AAP', true, 153000),
(12, 'Mangol Puri', 'North West Delhi', 'Raj Kumar Chauhan', 'AAP', true, 213000),
(14, 'Shalimar Bagh', 'North West Delhi', 'Rekha Gupta', 'BJP', false, 189000),
(16, 'Tri Nagar', 'North West Delhi', 'Tilak Ram Gupta', 'BJP', false, 143000),

-- West Delhi
(11, 'Nangloi Jat', 'West Delhi', 'Manoj Kumar Shokeen', 'BJP', false, 182000),
(25, 'Moti Nagar', 'West Delhi', 'Harish Khurana', 'BJP', false, 149000),
(26, 'Madipur', 'West Delhi', 'Kailash Gangwal', 'AAP', true, 138000),
(27, 'Rajouri Garden', 'West Delhi', 'Manjinder Singh Sirsa', 'BJP', false, 161000),
(28, 'Hari Nagar', 'West Delhi', 'Shyam Sharma', 'BJP', false, 155000),
(29, 'Tilak Nagar', 'West Delhi', 'Jarnail Singh', 'AAP', false, 170000),
(30, 'Janakpuri', 'West Delhi', 'Ashish Sood', 'BJP', false, 183000),

-- South West Delhi
(31, 'Vikaspuri', 'South West Delhi', 'Pankaj Kumar Singh', 'BJP', false, 176000),
(32, 'Uttam Nagar', 'South West Delhi', 'Pawan Sharma', 'AAP', false, 205000),
(33, 'Dwarka', 'South West Delhi', 'Pradyuman Rajput', 'BJP', false, 198000),
(34, 'Matiala', 'South West Delhi', 'Sandeep Sehrawat', 'AAP', false, 214000),
(35, 'Najafgarh', 'South West Delhi', 'Neelam Pahalwan', 'BJP', false, 167000),
(36, 'Bijwasan', 'South West Delhi', 'Kailash Gahlot', 'AAP', false, 152000),
(37, 'Palam', 'South West Delhi', 'Kuldeep Solanki', 'BJP', false, 179000),

-- Central Delhi
(2, 'Burari', 'Central Delhi', 'Sanjeev Jha', 'AAP', false, 203000),
(3, 'Timarpur', 'Central Delhi', 'Surya Prakash Khatri', 'BJP', false, 156000),
(19, 'Sadar Bazar', 'Central Delhi', 'Som Dutt', 'AAP', false, 131000),
(20, 'Chandni Chowk', 'Central Delhi', 'Punardeep Sawhney', 'BJP', false, 124000),
(21, 'Matia Mahal', 'Central Delhi', 'Aaley Mohammad Iqbal', 'AAP', false, 139000),
(22, 'Ballimaran', 'Central Delhi', 'Imran Hussain', 'AAP', false, 127000),
(23, 'Karol Bagh', 'Central Delhi', 'Vishesh Ravi', 'AAP', true, 142000),

-- New Delhi
(24, 'Patel Nagar', 'New Delhi', 'Pravesh Ratn', 'BJP', true, 148000),
(38, 'Delhi Cantonment', 'New Delhi', 'Virender Singh Kadian', 'AAP', false, 88000),
(39, 'Rajinder Nagar', 'New Delhi', 'Umang Bajaj', 'BJP', false, 137000),
(40, 'New Delhi', 'New Delhi', 'Parvesh Sahib Singh Verma', 'BJP', false, 119000),
(44, 'R.K. Puram', 'New Delhi', 'Anil Kumar Sharma', 'BJP', false, 153000),
(50, 'Greater Kailash', 'New Delhi', 'Shikha Roy', 'BJP', false, 168000),

-- South Delhi
(43, 'Malviya Nagar', 'South Delhi', 'Satish Upadhyay', 'BJP', false, 175000),
(45, 'Mehrauli', 'South Delhi', 'Gajender Yadav', 'AAP', false, 161000),
(46, 'Chhatarpur', 'South Delhi', 'Kartar Singh Tanwar', 'BJP', false, 183000),
(47, 'Deoli', 'South Delhi', 'Prem Chauhan', 'AAP', true, 152000),
(48, 'Ambedkar Nagar', 'South Delhi', 'Ajay Dutt', 'AAP', true, 169000),

-- South East Delhi
(41, 'Jangpura', 'South East Delhi', 'Tarvinder Singh Marwah', 'BJP', false, 144000),
(42, 'Kasturba Nagar', 'South East Delhi', 'Neeraj Basoya', 'AAP', false, 136000),
(49, 'Sangam Vihar', 'South East Delhi', 'Chandan Kumar Choudhary', 'BJP', false, 221000),
(51, 'Kalkaji', 'South East Delhi', 'Atishi Marlena', 'AAP', false, 178000),
(52, 'Tughlakabad', 'South East Delhi', 'Sahi Ram', 'AAP', false, 165000),
(53, 'Badarpur', 'South East Delhi', 'Ram Singh Netaji', 'BJP', false, 192000),
(54, 'Okhla', 'South East Delhi', 'Amanatullah Khan', 'AAP', false, 187000),

-- East Delhi
(55, 'Trilokpuri', 'East Delhi', 'Ravi Kant', 'BJP', true, 158000),
(56, 'Kondli', 'East Delhi', 'Kuldeep Kumar', 'AAP', true, 163000),
(57, 'Patparganj', 'East Delhi', 'Ravinder Singh Negi', 'BJP', false, 197000),
(58, 'Laxmi Nagar', 'East Delhi', 'Abhay Verma', 'BJP', false, 182000),
(60, 'Krishna Nagar', 'East Delhi', 'Anil Goyal', 'BJP', false, 174000),
(61, 'Gandhi Nagar', 'East Delhi', 'Arvinder Singh Lovely', 'AAP', false, 149000),

-- Shahdara
(59, 'Vishwas Nagar', 'Shahdara', 'Om Prakash Sharma', 'BJP', false, 166000),
(62, 'Shahdara', 'Shahdara', 'Sanjay Goyal', 'BJP', false, 154000),
(63, 'Seemapuri', 'Shahdara', 'Veer Singh Dhingan', 'AAP', true, 171000),
(64, 'Rohtas Nagar', 'Shahdara', 'Jitender Mahajan', 'BJP', false, 143000),
(67, 'Babarpur', 'Shahdara', 'Gopal Rai', 'AAP', false, 188000),

-- North East Delhi
(65, 'Seelampur', 'North East Delhi', 'Chaudhary Zubair Ahmad', 'AAP', false, 194000),
(66, 'Ghonda', 'North East Delhi', 'Ajay Mahawar', 'BJP', false, 178000),
(68, 'Gokalpur', 'North East Delhi', 'Surendra Kumar', 'AAP', true, 169000),
(69, 'Mustafabad', 'North East Delhi', 'Mohan Singh Bisht', 'BJP', false, 201000),
(70, 'Karawal Nagar', 'North East Delhi', 'Kapil Mishra', 'BJP', false, 213000)

ON CONFLICT (id) DO NOTHING;

-- Update sequence to start from 71
SELECT setval('constituencies_id_seq', (SELECT MAX(id) FROM constituencies));
