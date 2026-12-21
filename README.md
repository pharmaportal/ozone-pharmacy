# OZONE PHARMACY
Independent public pharmacy website. Only this repository's workbook controls OZONE inventory.
## Weekly stock
1. Download medicine-stock.xlsx from this repo. On Stock, keep the existing supported headers in row 5 and enter verified stock starting row 6. Blank optional fields and completely empty columns are allowed. Quantity zero means out of stock; a blank quantity is unknown.
2. Set Stock Details C5 to the actual verification date and C6 to Publish. Pending is only for the empty initial file.
3. Upload the workbook under the same filename in this repo's main branch. The Deploy pharmacy website workflow validates it and publishes the new inventory. Check Actions for the result. A failed validation must be corrected before new data becomes live.
4. Never upload confidential patient/customer or supplier-only details: the repository is public. Hospital disclosure fields are required when pharmacyType is set to hospital in data.js.
## UI and identity
Edit index.html, styles.css, app.js and data.js independently of other pharmacies. Use a separate feature branch and merge into main after testing. Unknown identity fields are null until verified. The website does not claim to be a fully verified pharmacy before required information is provided.
