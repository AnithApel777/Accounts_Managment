# அடைக்கல மாதா ஆலயம், ராமுடையான்பட்டி (MERN)

## Run on your computer
Needs Node.js 18+ and MongoDB (local, or a free MongoDB Atlas link).

    npm run setup
    cp server/.env.example server/.env     # set MONGO_URI and ADMIN_PIN
    npm run server                         # terminal 1
    npm run client                         # terminal 2, open http://localhost:5173

## Host as one app
    npm run setup && npm run build && npm start

## How it works
- Rate is PER MONTH (default 2%). Monthly = principal x rate / 100, Yearly = Monthly x 12,
  Total = principal + Yearly. To change this, edit `calculate` in client/src/utils.js
  and the POST route in server/index.js.
- Name: type in English; Tamil comes from Google Input Tools (unofficial, free endpoint),
  with an offline approximation if it is unavailable. The Tamil box is editable.
- Without the PIN, entries stay only on the open page (calculator and PDF still work).
  Enter the PIN first to save to MongoDB.
- The PDF is stored as page images, so its text cannot be selected or searched.

## Images (client/public)
logo.png, sky.jpg (page background), hero-church.png and hero-matha.png (banner).
