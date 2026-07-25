# SLIATE - VLMS (Verification & Management System)

An integrated management platform developed for SLIATE (Sri Lanka Institute of Advanced Technological Education) to streamline student record verification, administrative operations, biometric data logging, and payment processing.

---

## 📌 Features

- **Student Data Management:** Structured data handling and batch import support for 1st-year and 2nd-year student records (`.xlsx`).
- **Biometric Integration:** Data logging and testing suite (`biometric_test.csv`) for student verification and attendance logging.
- **Payment Gateway Testing:** Integrated payment processing test script (`test_payment.js`).
- **Mobile Application (`sliate-app`):** Android / Cross-platform app interface for users.
- **Backend API (`sliate-backend`):** Robust backend service handling server logic, authentication, and data persistence.

---

## 🛠️ Tech Stack

### **Frontend & Mobile**
- **Mobile App:** Kotlin / Jetpack Compose (Android Studio)

### **Backend & Database**
- **Backend Service:** Laravel / Node.js
- **Database:** MySQL / MongoDB
- **Scripting:** JavaScript

---

## 📁 Repository Structure

```text
SLIATE-VLMS/
│
├── sliate-app/           # Mobile Application source code
├── sliate-backend/       # Backend REST API source code
│
├── 1st year student.xlsx # Initial student dataset (1st Year)
├── 2nd year student.xlsx # Initial student dataset (2nd Year)
├── biometric_test.csv    # Test data for biometric authentication
└── test_payment.js       # Payment integration test script
