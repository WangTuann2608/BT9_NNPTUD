var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
let mongoose = require('mongoose')


var app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

//domain:port/api/v1/products
//domain:port/api/v1/users
//domain:port/api/v1/categories
//domain:port/api/v1/roles



mongoose.connect('mongodb+srv://DB_NNPTUD:demo@nnptud.u9adwh8.mongodb.net/NNPTUD_BT6?appName=NNPTUD');
mongoose.connection.on('connected', function () {
  console.log("connected");
})
mongoose.connection.on('disconnected', function () {
  console.log("disconnected");
})

app.use('/', require('./routes/index'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/roles', require('./routes/roles'));
app.use('/api/v1/products', require('./routes/products'))
app.use('/api/v1/categories', require('./routes/categories'))
app.use('/api/v1/messages', require('./routes/messages'))
// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
  const status = err.status || 500;
  const isDev = req.app.get('env') === 'development';

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({
      message: err.message || 'Internal Server Error',
      status,
      ...(isDev ? { stack: err.stack } : {})
    });
  }

  if (req.accepts('html')) {
    return res.status(status).send(`<h1>${status}</h1><p>${err.message || 'Error'}</p>`);
  }

  return res.status(status).type('txt').send(err.message || 'Error');
});

module.exports = app;
