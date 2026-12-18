# Deploying on Render

One Render web service runs everything: the API, the live socket and the built web app (the server serves `client/dist`
when `NODE_ENV=production`). The blueprint is [render.yaml](../render.yaml).

1. **Database.** Render has no MongoDB. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user,
   and under *Network Access* allow `0.0.0.0/0` (Render's addresses change). Copy the connection string, for example
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/vedaz-chat`.
2. **Service.** In Render choose *New → Blueprint*, pick this repository and branch, and paste the string as `MONGO_URI` when asked.
   `JWT_SECRET` is generated for you.
3. Open the URL Render gives you and sign up (the demo accounts exist only if you run `npm run seed` against the same database).

Good to know:
- On the free plan the service sleeps after 15 minutes without visits; the first request afterwards takes about a minute.
- Uploaded files are stored on the service's disk, which Render's free plan wipes on every deploy and restart.
  Use a paid disk or object storage for anything that has to last.
- One instance only: scaling out needs the Redis adapter (assignment D2).
