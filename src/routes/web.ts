import express, { Express } from 'express';

const router = express.Router();

// app là đối tượng server tạo bởi express() bên app.ts nên kiểu của nó là Express
const webRoutes = (app: Express) => {
  router.get('/', (req, res) => {
    res.send('Welcome to the home page!');
  });
  app.use('/', router);
};

export default webRoutes;
