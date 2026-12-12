export const en = {
  brand: {
    first: "School",
    second: "Management",
    full: "School Management",
    tagline:
      "Unified academic, fee collection, and result management portal for students, guardians, office staff, and administration.",
    address: "Main Campus Road, Dhaka 1230, Bangladesh",
    officeHoursLabel: "Office hours:",
    officeHoursValue: "Sun – Thu, 8:00 AM – 4:00 PM",
    copyright: "© 2026 School Management. All rights reserved.",
  },
  nav: {
    home: "Home",
    about: "About",
    academics: "Academics",
    admissions: "Admissions",
    notices: "Notices",
    contact: "Contact",
    signIn: "Sign in",
    register: "Register",
    guardianRegister: "Guardian Register",
    dashboard: "Dashboard",
    openDashboard: "Open Dashboard",
    backToHome: "Back to home",
    website: "Website",
    openMenu: "Open menu",
    closeMenu: "Close menu",
  },
  footer: {
    columns: {
      school: "School",
      portals: "Portals",
      information: "Information",
      legal: "Legal",
    },
    links: {
      home: "Home",
      aboutUs: "About Us",
      academics: "Academics",
      admissions: "Admissions",
      signIn: "Sign in",
      guardianRegister: "Guardian Register",
      roleDashboard: "Role Dashboard",
      resetPassword: "Reset Password",
      notices: "Notices",
      contactOffice: "Contact Office",
      verifyEmail: "Verify Email",
      privacyPolicy: "Privacy Policy",
      termsConditions: "Terms & Conditions",
    },
    social: {
      facebook: "Facebook",
      youtube: "YouTube",
      instagram: "Instagram",
    },
  },
  pages: {
    home: {
      title: "Run your whole school from one place.",
      description:
        "Admissions, student ID cards, monthly fee collection, exam marksheets, and instant guardian notifications — built for Bangladeshi schools in English & Bangla.",
    },
    about: {
      title: "About Our School",
      description:
        "This page is ready and will be populated with school overview, mission, and leadership details later.",
    },
    academics: {
      title: "Academic Programs",
      description:
        "This page is ready and will present classes, subjects, curriculum, and examination schedules.",
    },
    admissions: {
      title: "Online Student Admission",
      description:
        "Submit a student admission application online without logging in. Our school administration will review and assign a permanent Student ID upon approval.",
    },
    notices: {
      title: "School Notices & Announcements",
      description:
        "This page is ready and will display published public notices once the Notices module is implemented.",
    },
    contact: {
      title: "Contact Our Office",
      description:
        "This page is ready and will include campus address, phone numbers, office hours, and contact details.",
    },
    privacy: {
      title: "Privacy Policy",
      description:
        "School Management privacy policy details will be published here.",
    },
    terms: {
      title: "Terms & Conditions",
      description:
        "School Management terms and conditions will be published here.",
    },
  },
  roles: {
    ADMIN: "Administrator",
    STAFF: "Office Staff",
    GUARDIAN: "Guardian",
  },
  sidebar: {
    overview: "Overview",
    students: "Students",
    admissionRequests: "Admission Requests",
    admission: "New Admission",
    idCards: "ID Cards",
    promotion: "Class Promotion",
    academics: "Academics",
    staffUsers: "Staff & Users",
    finance: "Finance & Fees",
    results: "Results & Marksheets",
    settings: "School Settings",
    collectFee: "Collect Fee",
    invoices: "Invoices & Dues",
    receipts: "Receipts & History",
    expenses: "Expenses",
    messages: "Messages",
    marksEntry: "Marks Entry",
    myChildren: "My Children",
    feesReceipts: "Fees & Receipts",
    publishedResults: "Published Results",
    applyAdmission: "Online Admission",
  },
  auth: {
    common: {
      emailLabel: "Email address",
      emailPlaceholder: "name@example.com",
      passwordLabel: "Password",
      confirmPasswordLabel: "Confirm password",
      showPassword: "Show password",
      hidePassword: "Hide password",
      backToSignIn: "Back to Sign in",
      genericError: "Something went wrong. Please try again.",
    },
    login: {
      title: "Welcome back",
      description:
        "Sign in with your email and password. You will be redirected to your role dashboard automatically.",
      passwordPlaceholder: "Enter your password",
      forgotPassword: "Forgot password?",
      submit: "Sign in",
      submitting: "Signing in...",
      invalidCredentials: "Invalid email or password.",
      resendVerification: "Resend verification email",
      resending: "Sending...",
      resendSuccess:
        "Verification email sent. Please check your inbox and spam folder.",
      resendError: "Could not resend verification email.",
      newGuardian: "New guardian?",
      createAccount: "Create an account",
    },
    register: {
      title: "Create your account",
      description:
        "Public registration creates a Guardian account. Office Staff accounts are provisioned by the School Administrator.",
      nameLabel: "Full name",
      namePlaceholder: "e.g. Md. Karim Uddin",
      passwordPlaceholder: "At least 8 characters",
      confirmPasswordPlaceholder: "Re-enter your password",
      submit: "Create Guardian account",
      submitting: "Creating account...",
      passwordMinError: "Password must be at least 8 characters long.",
      passwordMismatchError: "Passwords do not match.",
      registerError: "Could not create account. Please try again.",
      alreadyHaveAccount: "Already have an account?",
      signInLink: "Sign in",
      verifyTitle: "Verify your email",
      verifyDescriptionPrefix: "We sent a verification link to",
      verifyDescriptionSuffix:
        "Click the link in your inbox to activate your Guardian account.",
      resendButton: "Resend verification email",
      resendingButton: "Resending...",
      resendSuccess: "A new verification email has been sent.",
      resendError: "Unable to resend verification email right now.",
    },
    forgotPassword: {
      title: "Forgot password",
      description:
        "Enter your registered email address and we will send you a link to reset your password.",
      submit: "Send reset link",
      submitting: "Sending link...",
      error: "Could not process password reset request.",
      sentTitle: "Check your email",
      sentPrefix: "If an account exists for",
      sentSuffix:
        "we have sent a password reset link that expires in 1 hour.",
    },
    resetPassword: {
      title: "Set a new password",
      description:
        "Choose a strong password for your School Management account.",
      newPasswordLabel: "New password",
      confirmNewPasswordLabel: "Confirm new password",
      newPasswordPlaceholder: "At least 8 characters",
      confirmNewPasswordPlaceholder: "Re-enter your new password",
      submit: "Reset password",
      submitting: "Updating password...",
      error: "Could not reset password. The link may have expired.",
      invalidTitle: "Invalid or expired link",
      invalidDescription:
        "This password reset link is missing, invalid, or has expired. Please request a new password reset email.",
      requestNewLink: "Request new reset link",
      successTitle: "Password updated",
      successDescription:
        "Your password has been reset successfully and all previous sessions have been signed out.",
      signInWithNew: "Sign in with new password",
    },
    verifyEmail: {
      title: "Verify your email",
      description:
        "Open the verification link sent to your email address to activate your account, then sign in.",
      goToSignIn: "Go to Sign in",
    },
  },
  dashboard: {
    overview: "Overview",
    navigation: "Navigation",
    backToWebsite: "Back to Website",
    signOut: "Sign out",
    signingOut: "Signing out...",
    loading: "Loading dashboard...",
    redirecting: "Redirecting to your dashboard...",
    guardActive: "Server-side role guard is active for",
    comingNext: "Ready for the next implementation stage.",
    admin: {
      title: "Admin Dashboard",
      description:
        "Manage academic structure, student admissions, promotions, staff accounts, fees, and published results from one workspace.",
    },
    staff: {
      title: "Office Staff Dashboard",
      description:
        "Manage daily school operations—look up students, enter exam marks from teachers' mark sheets, collect monthly fees, issue receipts, track dues, and record expenses.",
    },
    guardian: {
      title: "Guardian Portal",
      description:
        "View your linked children's profiles, permanent Student IDs, fee receipts, and published exam results.",
    },
  },
  modules: {
    common: {
      search: "Search",
      filter: "Filter",
      all: "All",
      save: "Save",
      saving: "Saving...",
      create: "Create",
      creating: "Creating...",
      cancel: "Cancel",
      view: "View",
      status: "Status",
      actions: "Actions",
      noData: "No records found yet.",
      current: "Current",
      active: "Active",
      inactive: "Inactive",
      graduated: "Graduated",
      transferred: "Transferred",
      withdrawn: "Withdrawn",
      promoted: "Promoted",
    },
    stats: {
      totalStudents: "Total Students",
      activeStudents: "Active Students",
      activeClasses: "Active Classes",
      totalUsers: "System Users",
      currentYear: "Academic Year",
    },
    students: {
      listTitle: "Students Directory",
      listSubtitle:
        "Search students by permanent Student ID (e.g. SM-0001), full name, or class.",
      admitTitle: "New Student Admission",
      admitSubtitle:
        "Admit a student into an active class. A permanent sequential Student ID (SM-0001, SM-0002...) is assigned automatically.",
      promoteTitle: "Class Promotion & Graduation",
      promoteSubtitle:
        "Promote students to the next academic year and class while preserving their permanent Student ID and full past history.",
      profileTitle: "Student Profile",
      studentId: "Student ID",
      fullName: "Student Full Name",
      academicYear: "Academic Year",
      className: "Class",
      rollNumber: "Roll Number",
      gender: "Gender",
      dateOfBirth: "Date of Birth",
      bloodGroup: "Blood Group",
      presentAddress: "Present Address",
      fatherName: "Father's Name",
      fatherPhone: "Father's Phone",
      motherName: "Mother's Name",
      guardianName: "Guardian Name",
      guardianPhone: "Guardian Phone",
      guardianEmail: "Guardian Account Email (Optional)",
      guardianRelation: "Relationship",
      admitButton: "Complete Admission",
      admitting: "Admitting student...",
      enrollmentHistory: "Academic Enrollment History",
      guardianDetails: "Guardian Information",
      linkGuardian: "Link Guardian Account",
      updateStatus: "Update Student Status",
      editProfile: "Edit Student Profile",
      nextIdNote: "Next Student ID will be assigned sequentially across the entire school.",
    },
    admissions: {
      queueTitle: "Admission Requests",
      queueSubtitle:
        "Review online admission applications submitted by parents and guardians. Permanent Student IDs (SM-XXXX) are generated only when you approve an application.",
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
      approveAdmit: "Approve & Admit",
      approving: "Approving...",
      reject: "Reject",
      rejecting: "Rejecting...",
      applicationNo: "Application No.",
      submitApplication: "Submit Admission Application",
      submittingApplication: "Submitting application...",
    },
    idCards: {
      title: "Student ID Cards",
      subtitle:
        "View registered students with complete profile details and photos, then generate and print official Student ID cards in one click.",
      generateCard: "Generate ID Card",
      printCard: "Print / Save PDF",
      printSelected: "Print Visible Cards",
      frontSide: "Front Side",
      backSide: "Back Side",
      emergencyContact: "Emergency Contact",
      session: "Session",
      principalSignature: "Authorized Signature",
      returnNotice:
        "If found, please return this ID card to the school administration office.",
    },
    academics: {
      title: "Academics Setup",
      subtitle:
        "Class 1 to Class 5 and default subjects are pre-configured. Add future academic years, classes (Class 6–10), or subjects anytime.",
      yearsTitle: "Academic Years",
      classesTitle: "Classes",
      subjectsTitle: "Subjects",
      addYear: "Add Academic Year",
      addClass: "Add Class",
      addSubject: "Add Subject",
      setCurrent: "Set as Current",
    },
    users: {
      title: "Staff & User Accounts",
      subtitle:
        "Create Office Staff or Admin accounts securely. Public registration is restricted to Guardians.",
      createTitle: "Create Privileged Account",
      roleLabel: "Account Role",
      createButton: "Create Account",
      creating: "Creating account...",
      allUsers: "Registered Users",
    },
    guardianPortal: {
      childrenTitle: "My Children",
      childrenSubtitle:
        "Students linked to your Guardian email appear here with their permanent Student ID and enrollment history.",
      noLinkedChildren:
        "No students are linked to your Guardian account yet. Please contact the School Administrator with your registered email address.",
    },
  },
  system: {
    loadingTitle: "Loading School Management",
    loadingSubtitle: "Preparing your workspace...",
    notFoundTitle: "Page not found",
    notFoundDescription:
      "The page you are looking for does not exist or may have been moved. Use the buttons below to get back on track.",
    backHome: "Back to Home",
    goToDashboard: "Go to Dashboard",
    errorTitle: "Something went wrong",
    errorDescription:
      "An unexpected error occurred while loading this page. Please try again.",
    tryAgain: "Try again",
  },
} as const;

type DeepStringify<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepStringify<T[K]>;
};

export type Dictionary = DeepStringify<typeof en>;
