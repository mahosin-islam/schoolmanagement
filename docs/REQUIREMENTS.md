SCHOOL MANAGEMENT SYSTEM
Master Project Requirements Document (PRD)
Project Type: School Management System
Architecture: Modular Monolith
Application: Full-Stack Next.js
Language: TypeScript
Database: PostgreSQL
ORM: Prisma
Development Environment: Local Development
UI Framework: Tailwind CSS + shadcn/ui
Project Status: Planning & Requirements Definition
Version: 1.0

1. Project Overview
একটি আধুনিক School Management System তৈরি করা হবে, যার মাধ্যমে একটি সম্পূর্ণ স্কুলের দৈনন্দিন Academic এবং Administrative কার্যক্রম ডিজিটালভাবে পরিচালনা করা যাবে।
সিস্টেমটির মাধ্যমে শিক্ষার্থী ভর্তি, শিক্ষার্থীর তথ্য সংরক্ষণ, ক্লাস ও সেকশন পরিচালনা, শিক্ষক নিয়োগ, মাসিক ফি সংগ্রহ, পেমেন্ট হিসাব, উপস্থিতি, পরীক্ষা, ফলাফল প্রকাশ, Guardian Management এবং অন্যান্য স্কুলের কার্যক্রম পরিচালনা করা যাবে।
এটি একটি Single-Institution Application হবে। অর্থাৎ প্রথম Version-এ একটি স্কুলের জন্য একটি সম্পূর্ণ Management System তৈরি করা হবে।
প্রতিষ্ঠানের Admin সম্পূর্ণ সিস্টেম নিয়ন্ত্রণ করবেন। Teacher নির্দিষ্ট Permission অনুযায়ী Academic কার্যক্রম পরিচালনা করবেন। Guardian নিজের সন্তানের তথ্য, উপস্থিতি, ফি এবং ফলাফল দেখতে পারবেন।
সিস্টেমটি এমনভাবে তৈরি করতে হবে যেন ভবিষ্যতে নতুন Feature, Module, Database Model এবং Business Logic সহজেই সংযুক্ত বা পরিবর্তন করা যায়।
2. Project Objectives
প্রধান উদ্দেশ্য:
স্কুলের সকল শিক্ষার্থীর তথ্য ডিজিটালভাবে সংরক্ষণ।
Admission এবং Student Lifecycle Management।
Academic Year এবং Class Promotion Management।
Monthly Fee এবং অন্যান্য Fee Collection Management।
Manual Payment Entry এবং Receipt Generation।
Examination এবং Result Management।
Guardian Portal তৈরি।
Teacher Management এবং Permission Control।
School Income, Expense এবং Financial Reporting।
Notice এবং Notification Management।
সম্পূর্ণ স্কুলের কার্যক্রম একটি Dashboard থেকে পরিচালনা।
Authentication & Authorization System
1. Authentication Technology
Better Auth will be used for Authentication.
PostgreSQL with Prisma will manage authentication data.
Email and Password-based Login.
Better Auth will manage sessions, password hashing and session renewal.
JWT is not required in the initial version.
2. User Roles
The system will support four roles:
ADMIN
ACCOUNTANT
TEACHER
GUARDIAN
Students will not have an independent login account in the initial version.
3. Registration
Public Registration will be available only for Guardians.
Guardian registration will automatically assign the GUARDIAN role.
Users cannot select or assign privileged roles during public registration.
Admin, Teacher and Staff accounts will be created through an authorized Admin-controlled process.
All accounts will use Email and Password for Login.
4. Login System
Users will log in using Email and Password.
The system will automatically identify the user's role.
Users will be redirected to their respective dashboards.
No role selection will be required during Login.
5. Password & Session Management
Email Verification.
Forgot Password and Password Reset through email.
Change Password.
Secure Session Management and Renewal.
Logout and Logout from All Devices.
Session expiration and revocation.
6. Role-Based Authorization
ADMIN: Full system access.
STAFF / ACCOUNTANT: Authorized administrative and financial operations.
TEACHER: Assigned classes, subjects and academic operations.
GUARDIAN: Access to their verified children's information.
All permissions must be verified on the server side.
7. Guardian-Student Relationship
Guardian accounts will be connected to students through a verified relationship.
One Guardian can access multiple children's profiles.
A Student can have multiple authorized Guardians.
Guardians can only access their linked children's information.
Students will not need separate login credentials.
3. User Roles & Access Control
প্রথম Version-এ তিনটি প্রধান Role থাকবে।
3.1 Admin
Admin হবে সম্পূর্ণ Application-এর প্রধান নিয়ন্ত্রণকারী।
Admin-এর Permission:
Dashboard Access
Student Admission
Student Management
Accounter Staff  
Guardian Management
Teacher Management
Academic Year Management
Student Promotion
Fee Management
Payment Collection
Receipt Management
Marks Management
Result Publishing
Notice Management
Income & Expense Management
Reports & Analytics
School Settings
User Management
Activity Logs
Admin-এর অনুমতি ছাড়া গুরুত্বপূর্ণ Academic ও Financial Data পরিবর্তন করা যাবে না।
3.2. Authorized Staff / Accountant
Limited Admin Access
টাকা-পয়সা এবং অফিসের দৈনন্দিন কাজ পরিচালনার জন্য একজন বা একাধিক Staff থাকতে পারেন।
Student Fee Payment গ্রহণ ও Entry করা
Payment Receipt Generate করা
Due Fee ও Payment History দেখা
Income ও Expense Entry করা (Admin অনুমতি দিলে)
Fee Collection Report দেখা (Permission অনুযায়ী)
গুরুত্বপূর্ণ: এই ব্যক্তিকে পুরো Admin Access দিতে হবে না। Main Admin নির্দিষ্ট Permission দেবেন।
3.2 Teacher (Sub-Admin)
Teacher-কে সীমিত Permission দেওয়া হবে।
Teacher-এর কাজ:
শিক্ষার্থীদের তথ্য দেখতে পারবে।
পরীক্ষার নম্বর Entry করতে পারবে।
নিজের পরীক্ষার নম্বর Submit করতে পারবে।
Exam Routine দেখতে পারবে।
Homework বা Assignment যোগ করতে পারবে (ভবিষ্যৎ Feature)।
School Notice দেখতে পারবে।
Teacher নিজে Result Publish করতে পারবে না। Admin অনুমোদন ও Publish করবেন।
Teacher অন্য Teacher-এর ব্যক্তিগত তথ্য, Financial Management অথবা Admin Settings Access করতে পারবে না।
3.3 Guardian
Guardian নিজের সন্তানের তথ্য দেখতে পারবেন।
Guardian Features:
Login / Logout
Multiple Children Management
Student Profile
Student ID Card
Class & Section Information
Roll Number
Academic History
Attendance History
Monthly Fee Details
Payment History
Due Fee Information
Payment Receipt
Published Examination Results
Examination Routine
School Notices
School Contact Information
Guardian কোনো Academic বা Financial Data পরিবর্তন করতে পারবেন না।
Note: প্রথম Version-এ আলাদা Student Login বাধ্যতামূলক নয়। Guardian Account থেকেই শিক্ষার্থীর তথ্য দেখা যাবে। ভবিষ্যতে Student Portal যুক্ত করা যাবে।
4. Dashboard Overview
প্রত্যেক Role-এর জন্য আলাদা Dashboard থাকবে।
4.1 Admin Dashboard
Dashboard-এ গুরুত্বপূর্ণ তথ্য:
Total Students
Active Students
New Admissions
Total Teachers
Present Students
Current Month Fee Collection
Total Due Fees
Recent Payments
Recent Results
Recent Notices
Monthly Income
Monthly Expenses
4.2 Teacher Dashboard
Upcoming Exams
Pending Marks Entry
Recent Notices
4.3 Guardian Dashboard
Children Overview
Current Class
Current Roll
Attendance Summary
Current Month Fee
Total Due
Recent Payment
Latest Published Result
School Notices
5. Student Admission Management
এটি সিস্টেমের অন্যতম প্রধান Module।
Admin নতুন শিক্ষার্থী ভর্তি করতে পারবেন।
5.1 Student Personal Information
Student Full Name
Student Photo
Date of Birth
Gender
Blood Group (Optional)
Birth Registration Number (Optional)
Religion (Optional)
Present Address
Permanent Address
Previous School (Optional)
5.2 Guardian Information
Father's Name
Father's Phone
Father's Occupation
Mother's Name
Mother's Phone
Mother's Occupation
Guardian Name
Guardian Relationship
Guardian Phone
Emergency Contact
একজন Guardian-এর একাধিক সন্তান থাকতে পারবে।
5.3 Admission Information
Unique Student ID
Admission Number
Admission Date
Academic Year
Class
Section
Roll Number
Admission Fee
Previous School Information
Admission সম্পন্ন হলে:
Student Profile তৈরি হবে।
Unique Student ID তৈরি হবে।
Guardian-এর সঙ্গে Student Relationship তৈরি হবে।
Student Enrollment তৈরি হবে।
Admission Fee Invoice তৈরি হবে (প্রযোজ্য হলে)।
Student ID Card Generate করা যাবে।
5.4 Student Status
ACTIVE
INACTIVE
GRADUATED
TRANSFERRED
WITHDRAWN
Student-এর পুরোনো Academic Record কখনো সাধারণ Delete Operation দিয়ে মুছে ফেলা যাবে না।
6. Academic Year & Student Promotion
প্রতিবছর নতুন Academic Year তৈরি করা যাবে।
উদাহরণ:
Academic Year 2026
Academic Year 2027
Academic Year 2028
একজন শিক্ষার্থী Class One থেকে Class Two-তে উঠলে তার Student Profile একই থাকবে।
শুধু নতুন Academic Enrollment তৈরি হবে।
প্রতিটি Enrollment-এ থাকবে:
Student ID
Academic Year
Class
Section
Roll Number
Enrollment Date
Enrollment Status
পুরোনো Enrollment History সংরক্ষিত থাকবে।
Promotion System
Admin একসঙ্গে পুরো Class-এর শিক্ষার্থীদের Promote করতে পারবেন।
উদাহরণ:
Class One → Class Two
Promotion-এর সময়:
শিক্ষার্থীদের তালিকা দেখা যাবে।
Eligible Students নির্বাচন করা যাবে।
নতুন Academic Year নির্বাচন করা যাবে।
নতুন Class নির্বাচন করা যাবে।
নতুন Section নির্বাচন করা যাবে।
নতুন Roll Number নির্ধারণ করা যাবে।
Promotion Confirm করা যাবে।
Promotion সম্পন্ন হলে আগের বছরের Enrollment অপরিবর্তিত থাকবে।
Class Five শেষ করলে শিক্ষার্থীকে GRADUATED করা যাবে।
7. Class, Section & Subject Management
Admin Academic Structure পরিচালনা করবেন।
Class Management
উদাহরণ:
Class One
Class Two
Class Three
Class Four
Class Five
ভবিষ্যতে আরও Class যোগ করা যাবে।
Section Management
Section A
Section B
Section C
প্রতিটি Class-এর একাধিক Section থাকতে পারবে।
Subject Management
Bangla
English
Mathematics
Science
Religion
Social Science
অন্যান্য বিষয়
Admin নতুন Subject তৈরি, Edit এবং Assign করতে পারবেন।
Teacher Assignment
একজন Teacher একাধিক Class ও Subject-এ Assign হতে পারবেন।
Class, Section, Subject এবং Teacher-এর Assignment আলাদাভাবে সংরক্ষণ করতে হবে।
8. Teacher Management
Admin নতুন Teacher Account তৈরি করবেন।
Teacher Information:
Full Name
Photo
Employee ID
Email
Phone
Address
Qualification
Designation
Joining Date
Assigned Class
Assigned Subject
Employment Status
Admin Teacher-এর Login Account তৈরি করবেন এবং প্রয়োজনীয় Permission নির্ধারণ করবেন।
Teacher Account Active অথবা Inactive করা যাবে।
9. Fee Management System
স্কুলের সকল শিক্ষার্থীর ফি এবং Payment Management একটি গুরুত্বপূর্ণ Module।
এখানে বিভিন্ন ধরনের Fee Category থাকবে।
9.1 Student Fee Categories
Admission Related Fees
Admission Fee
Registration Fee
Admission Form Fee
Session Admission Fee
Monthly Fees
Monthly Tuition Fee
Monthly Coaching Fee
Monthly Transport Fee
Monthly Computer Lab Fee
Examination Fees
First Term Exam Fee
Second Term Exam Fee
Half Yearly Exam Fee
Annual Exam Fee
Model Test Fee
Practical Exam Fee
Other Fees
Annual Development Fee
Library Fee
Sports Fee
Cultural Program Fee
ID Card Fee
Diary Fee
Uniform Fee
Book Fee
Certificate Fee
Transfer Certificate Fee
Late Fine
Other Custom Fees
সব Fee Category বাধ্যতামূলক হবে না। Admin প্রয়োজন অনুযায়ী Fee Category তৈরি, Edit, Activate এবং Deactivate করতে পারবেন।
9.2 Fee Structure
Admin প্রতিটি Class অনুযায়ী Fee Structure তৈরি করবেন।
উদাহরণ:
Fee Type
Class One
Monthly Tuition
৳500
Monthly Coaching
৳200
Transport
৳300
Library
৳100

একটি Fee বাধ্যতামূলক অথবা Optional হতে পারবে।
Fee Structure-এ Effective Date এবং Academic Year থাকবে, যাতে ভবিষ্যতে ফি পরিবর্তন করলেও পুরোনো Invoice-এর পরিমাণ পরিবর্তিত না হয়।
9.3 Monthly Fee Generation
Admin নির্দিষ্ট মাসের জন্য শিক্ষার্থীদের Invoice Generate করবেন।
উদাহরণ:
January 2027
Class One-এর প্রত্যেক Active Student-এর জন্য Invoice তৈরি হবে।
Invoice Information:
Invoice Number
Student ID
Academic Year
Class
Month
Fee Items
Total Amount
Paid Amount
Due Amount
Due Date
Invoice Status
একই Student-এর জন্য একই Fee Period-এর Invoice যেন Duplicate তৈরি না হয়।
9.4 Manual Payment Collection
এই Application-এ প্রথম Version-এ কোনো Online Payment Gateway থাকবে না।
Guardian সরাসরি স্কুলে এসে টাকা জমা দেবেন।
Admin বা অনুমোদিত Accountant Payment Entry করবেন।
Payment Entry Process:
Admin Payment Collection Page খুলবেন।
Academic Year নির্বাচন করবেন।
Class নির্বাচন করবেন।
Student Roll অথবা Student ID দিয়ে Search করবেন।
Student Profile এবং Due Invoice দেখতে পাবেন।
কোন Fee-এর টাকা জমা হচ্ছে তা নির্বাচন করবেন।
Payment Amount Entry করবেন।
Payment Method নির্বাচন করবেন।
Payment Confirm করবেন।
এখানে bKash বা Nagad Integration থাকবে না। শুধু বাইরে থেকে পাওয়া পেমেন্টের Method হিসেবে Record রাখা যাবে।
Payment সম্পন্ন হলে:
Invoice Paid Amount আপডেট হবে।
Due Amount হিসাব হবে।
Unique Receipt Number তৈরি হবে।
Printable Receipt তৈরি হবে।
Payment History সংরক্ষিত হবে।
9.5 Partial Payment
একজন Guardian সম্পূর্ণ টাকা একবারে না দিয়ে কিছু টাকা জমা দিতে পারবেন।
উদাহরণ:
Total Fee: ৳1,000
First Payment: ৳500
Remaining Due: ৳500
দ্বিতীয়বার Payment করলে Due আপডেট হবে।
একটি Payment একাধিক Invoice-এ Allocate করার সুবিধাও ভবিষ্যতে রাখা যাবে।
9.6 Fee Reports
Daily Collection Report
Monthly Collection Report
Class-wise Collection
Student-wise Payment History
Due Fee Report
Unpaid Student List
Fee Category-wise Report
Refund Report
10. School Expense Management
Student Fee এবং School Expense দুটি সম্পূর্ণ আলাদা বিষয়।
Student Fee হলো শিক্ষার্থীদের কাছ থেকে সংগৃহীত টাকা।
School Expense হলো প্রতিষ্ঠান পরিচালনার জন্য ব্যয় করা টাকা।
Expense Categories:
Electricity Bill
Water Bill
Internet Bill
Teacher Salary
Staff Salary
House Rent
Office Expenses
Stationery
Cleaning Expenses
Maintenance
Transportation Expenses
Event Expenses
Other Expenses
Admin Expense Entry করবেন।
Expense Information:
Expense Title
Expense Category
Amount
Date
Payment Method
Description
Attachment / Receipt
Created By
Expense Reports:
Daily Expenses
Monthly Expenses
Category-wise Expenses
Income vs Expense
Financial Summary
11. Examination Management
Marks Entry
Teacher নিজের Assigned Subject-এর নম্বর Entry করতে পারবেন।
Marks Information:
Student
Exam
Subject
Obtained Marks
Full Marks
Remarks
Submitted By
Marks Entry সম্পন্ন হলে Teacher Admin-এর কাছে Submit করবেন।
12. Result Management & Publishing
Result Management-এর জন্য Draft, Review এবং Published Workflow থাকবে।
Workflow:
Teacher Marks Entry করবেন।
Teacher Marks Submit করবেন।
Admin Marks Verify করবেন।
প্রয়োজন হলে Admin Correction করবেন।
Admin Result Publish করবেন।
Guardian Published Result দেখতে পারবেন।
Result Status:
DRAFT
SUBMITTED
VERIFIED
PUBLISHED
Result Publish হওয়ার আগে Guardian Result দেখতে পারবেন না।
Admin Result Unpublish বা সংশোধন করতে পারবেন, তবে প্রতিটি গুরুত্বপূর্ণ পরিবর্তন Audit Log-এ সংরক্ষণ করতে হবে।
Result Calculation
Subject-wise Marks
Total Marks
Percentage
Grade
GPA (যদি প্রযোজ্য হয়)
Merit Position (যদি স্কুল ব্যবহার করে)
Grading System Admin Settings থেকে Configurable হবে।
Result Features
Individual Student Result
Class-wise Result
Subject-wise Result
Merit List
PDF Marksheet
Previous Exam Results
Result Publishing History
Result প্রকাশ হলে Guardian Dashboard-এ নতুন Result দেখা যাবে।
14. Guardian Management
একজন Guardian-এর একাধিক Student থাকতে পারবে।
Guardian Information:
Name
Phone
Email
Address
Relationship
Guardian Login করে নিজের সন্তানদের মধ্যে Switch করতে পারবেন।
Guardian Dashboard থেকে:
Student Information
Academic History
Attendance
Fee Invoice
Payment History
Due Information
Published Results
Notices
দেখতে পারবেন।
15. Student ID Card
প্রত্যেক Student-এর জন্য Unique ID Card তৈরি করা যাবে।
ID Card Information:
School Logo
School Name
Student Photo
Student Name
Student ID
Class
Section
Roll
Academic Year
QR Code
Admin Individual অথবা Bulk ID Card Generate ও Print করতে পারবেন।
16. Notice & Announcement Management
Admin স্কুলের Notice Publish করতে পারবেন।
Notice Types:
General Notice
Examination Notice
Holiday Notice
Fee Notice
Admission Notice
Event Notice
Notice Information:
Title
Description
Attachment
Publish Date
Expiry Date
Target Audience
Status
Target Audience:
All Users
Teachers
Guardians
Specific Class
Specific Section
শুধু Published Notice সংশ্লিষ্ট Users দেখতে পারবেন।
17. Reports & Analytics
Admin Dashboard থেকে বিভিন্ন Report Generate করতে পারবেন।
Student Reports:
Total Students
Class-wise Students
Gender-wise Students
New Admissions
Active Students
Graduated Students
Transferred Students
Financial Reports:
Total Fee Collection
Monthly Collection
Total Due
Daily Payments
Monthly Expenses
Income & Expense Summary
Academic Reports:
Attendance Summary
Exam Performance
Class-wise Result
Subject-wise Performance
Student Academic History
প্রয়োজন অনুযায়ী PDF ও Excel Export সুবিধা রাখা হবে।

18. Public Pages
Application-এর Public Website থাকবে।
Pages:
Home
About
Contact
Login
Admission Information
Online Admission Application (Future)
Privacy Policy
Terms & Conditions
প্রথম Version-এ Public Website-এর মূল উদ্দেশ্য হবে প্রতিষ্ঠানের পরিচিতি ও যোগাযোগের তথ্য প্রদর্শন করা।
20. Future Features
নিচের Feature-গুলো প্রথম Version-এর জন্য বাধ্যতামূলক নয়।
ভবিষ্যতে প্রয়োজন অনুযায়ী যোগ করা যাবে।
Online Admission Application
SMS Notifications
Email Notifications
Parent-Teacher Messaging
Homework & Assignment
Class Routine
Library Management
Transport Management
Staff Payroll
Inventory Management
Certificate Generation
School Events
Online Learning Materials
Student Discipline Records
Advanced Analytics
Mobile Application
21. Technical Architecture
Application একটি Modular Monolith Architecture অনুসরণ করবে।
Frontend এবং Backend সম্পূর্ণ Next.js Application-এর মধ্যেই থাকবে।
প্রথম Version-এ আলাদা Express.js Backend বা Microservices ব্যবহার করা হবে না।
Technology Stack
Layer
Technology
Framework
Next.js App Router
Language
TypeScript
UI
Tailwind CSS
Components
shadcn/ui
Database
PostgreSQL
ORM
Prisma
Validation
Zod
Form Management
React Hook Form
Authentication
Better Auth / Auth.js
Data Fetching
TanStack Query
Charts
Recharts
Icons
Lucide
File Storage
Local Development / Cloud Storage Later
PDF
PDF Generation Library

Local Development
Development Environment:
Node.js
npm
Next.js
PostgreSQL
pgAdmin (Optional)
Prisma CLI
VS Code / Antigravity
Database Local Machine-এ PostgreSQL Server হিসেবে চলবে।
Application Localhost থেকে Run হবে।
22. Database Design Principles
Database Design হবে Relational এবং Normalized।
প্রধান Model:
Authentication
User
Account (if required by auth provider)
Session
Role
Permission
UserRole
RolePermission
School
SchoolProfile
SchoolSettings
Academic
AcademicYear
Class
Section
Subject
ClassSubject
Student
Guardian
GuardianStudent
StudentEnrollment
TeacherProfile
TeacherAssignment
Finance
FeeCategory
FeeStructure
FeeInvoice
InvoiceItem
Payment
PaymentAllocation
Receipt
ExpenseCategory
Expense
Examination
Examination
ExamSubject
Marks
GradingPolicy
Result
Attendance
Attendance
AttendanceSummary (Optional / Derived)
Communication
Notice
Notification
System
AuditLog
ActivityLog
FileAttachment
এটি প্রাথমিক Model List। Final Prisma Schema তৈরির সময় প্রয়োজন অনুযায়ী Supporting Models, Enums, Indexes, Relations এবং Constraints নির্ধারণ করতে হবে।
Database Rules
Primary Key হিসেবে UUID ব্যবহার করা যেতে পারে।
গুরুত্বপূর্ণ Model-এ Created At এবং Updated At থাকবে।
প্রয়োজন অনুযায়ী Soft Delete ব্যবহার করতে হবে।
Financial Transaction সরাসরি Delete করা যাবে না।
Student Academic History সংরক্ষণ করতে হবে।
Unique Constraints এবং Foreign Keys সঠিকভাবে নির্ধারণ করতে হবে।
Fee ও Payment-এর মধ্যে সঠিক Relationship রাখতে হবে।
Database Schema পরিবর্তনের জন্য Prisma Migration ব্যবহার করতে হবে।
Historical Records-এর Snapshot Data সংরক্ষণ করতে হবে যেখানে প্রয়োজন।
Database Migration-এর আগে গুরুত্বপূর্ণ Data Backup রাখতে হবে।
23. Result, Payment & Other Publishing Rules
সিস্টেমের গুরুত্বপূর্ণ Data-এর জন্য Draft এবং Publish Workflow ব্যবহার করতে হবে।
উদাহরণ:
Result:
Teacher Marks Submit → Admin Verify → Admin Publish → Guardian View
Notice:
Admin Draft → Admin Publish → Guardian / Teacher View
Fee Invoice:
Admin Generate → Invoice Active → Payment Collection → Receipt Generate
Payment:
Admin Payment Entry → Transaction Save → Invoice Update → Receipt Generate
Publish করা Result বা Confirm করা Payment-এর পরিবর্তন Audit Trail ছাড়া করা যাবে না।
24. Security Requirements
Secure Authentication
Password Hashing
Server-side Authorization
Role-based Permission
Input Validation
Secure Database Queries
CSRF Protection যেখানে প্রযোজ্য
Rate Limiting
Secure File Upload
Sensitive Data Protection
Audit Logging
Session Management
প্রত্যেক Server Action এবং API Route-এ Authentication ও Permission যাচাই করতে হবে।
Frontend-এ Button Hide করলেই Permission Security নিশ্চিত হয় না।
25. Development & Maintenance Rules
এই Project দীর্ঘমেয়াদি হবে। তাই Development শুরু থেকেই Documentation-driven হতে হবে।
Project Root-এ নিচের Documentation Files রাখা হবে:
REQUIREMENTS.md — সম্পূর্ণ Business Requirements ও Features।
AGENTS.md — AI Coding Agent-এর Development Instructions।
ARCHITECTURE.md — Application Architecture।
DATABASE_SCHEMA.md — Database Models ও Relationships।
API_DOCUMENTATION.md — API ও Server Action Documentation।
PROJECT_STATUS.md — Completed, In Progress এবং Pending Tasks।
CHANGELOG.md — গুরুত্বপূর্ণ Project Changes।
ENV.example — প্রয়োজনীয় Environment Variables-এর Template।
Schema Modification Rules
Database Schema ভবিষ্যতে পরিবর্তনযোগ্য হতে হবে।
যখন নতুন Feature প্রয়োজন হবে:
প্রথমে Requirements Update করতে হবে।
Database Relationship যাচাই করতে হবে।
Prisma Schema পরিবর্তন করতে হবে।
নতুন Migration তৈরি করতে হবে।
Migration Local Database-এ Test করতে হবে।
Existing Data ঠিক আছে কিনা যাচাই করতে হবে।
প্রয়োজনীয় API এবং UI Update করতে হবে।
Regression Testing করতে হবে।
Documentation Update করতে হবে।
Existing Database Reset করে নতুন করে তৈরি করা যাবে না, যদি না Development-এর জন্য স্পষ্টভাবে অনুমোদিত হয় এবং Data Loss গ্রহণযোগ্য হয়।
Production-এ Migration-এর আগে Backup এবং Migration Review বাধ্যতামূলক।
AI Development Rules
Antigravity বা অন্য AI Coding Agent ব্যবহার করার সময়:
একবারে পুরো Project Generate করা যাবে না।
Module-by-Module Development করতে হবে।
Existing Architecture না বুঝে পরিবর্তন করা যাবে না।
অপ্রয়োজনীয় Dependency যোগ করা যাবে না।
TypeScript Strict Mode বজায় রাখতে হবে।
Business Logic UI Components-এর মধ্যে রাখা যাবে না।
Validation Server Side-এ করতে হবে।
Database Access Prisma Services-এর মাধ্যমে পরিচালনা করতে হবে।
প্রতিটি Module-এর Testing করতে হবে।
কাজ শেষ হলে Documentation Update করতে হবে।
Existing Feature নষ্ট না করে নতুন Feature যোগ করতে হবে।
26. Initial Development Scope
প্রথম Version-এর Development Priority:
Stage 1: Project Foundation
Next.js Setup
TypeScript Setup
Tailwind Setup
shadcn/ui Setup
PostgreSQL Connection
Prisma Setup
Authentication
Admin / Teacher / Guardian Roles
Stage 2: Academic Foundation
School Settings
Academic Year
Class
Section
Subject
Teacher Management
Stage 3: Student Management
Student Admission
Guardian Management
Student Enrollment
Student Profile
Student Promotion
Student ID Card
Stage 4: Financial Management
Fee Categories
Fee Structures
Monthly Invoice
Manual Payment
Receipt
Due Management
Expense Management
Stage 5: Academic Operations
Attendance
Examination
Marks Entry
Result Calculation
Result Publishing
Guardian Result View
Stage 6: Finalization
Dashboard Analytics
Notice Management
Reports
PDF / Excel Export
Security Testing
Performance Testing
Deployment Preparation

27. Final Project Vision
এই Software-এর চূড়ান্ত লক্ষ্য হলো একটি প্রতিষ্ঠানের দৈনন্দিন Academic, Administrative এবং Financial কার্যক্রমকে একটি Centralized Digital Platform-এর মাধ্যমে পরিচালনা করা।
Admin সম্পূর্ণ প্রতিষ্ঠান নিয়ন্ত্রণ করবেন।
Teacher নিজের Assigned Academic কাজ পরিচালনা করবেন।
Guardian নিজের সন্তানের Academic এবং Financial Information দেখতে পারবেন।
প্রতিটি Academic Year, Student Enrollment, Fee Transaction, Attendance এবং Examination-এর History সংরক্ষিত থাকবে।
Application এমন Modular এবং Maintainable Architecture-এ তৈরি করতে হবে, যাতে ভবিষ্যতে নতুন Features, Modules এবং Database Schema পরিবর্তন করা যায়, কিন্তু Existing Data ও Functionality ক্ষতিগ্রস্ত না হয়।
এই Document হবে Project-এর Initial Source of Truth। Development চলাকালে অনুমোদিত Requirements পরিবর্তন হলে এই Document এবং সংশ্লিষ্ট Technical Documentation Update করতে হবে।

