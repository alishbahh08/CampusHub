# CampusHub — Firestore practice lab

1. Extract this ZIP and open its folder in VS Code.
2. In the terminal, run `npm install` then `npm run dev`. Open the displayed localhost URL. Demo mode works without Firebase credentials and stores fictional data in your browser.
3. Create a project at https://console.firebase.google.com/ and create a Standard Firestore database in temporary test mode. Use only fictional data.
4. Register a Web app and copy its firebaseConfig object. In firebase-config.js, replace the placeholder object with the real object, retaining `export const firebaseConfig =`.
5. Save, reload the page, and verify it reports a successful Firestore read. Demo records do not transfer to Firestore; load sample records again.
6. Courses: Load sample records (four), view all, edit one instructor, edit another course's credit hours, delete a course. Verify in Firestore Data tab.
7. Students: Load sample records (five), run all four filters, CGPA descending, Top 3, and High-performing CS. If the combined query requires an index, use the error link and retry after it is ready.
8. Open two tabs; start listener in tab 2, add and edit a student in tab 1. Observe tab 2, then stop listener.
9. Screenshot actual Firebase collections, CRUD outputs, queries and both tabs. Submit app.js as source code. Sample names and some course codes are illustrative.
10. After the lab, deny unauthenticated reads/writes in Firestore Rules or delete the temporary lab project. Do not use test mode for real academic data.

Node.js 22 LTS or newer compatible version recommended. Dependencies require internet to install. Demo is not evidence of cloud operation.
