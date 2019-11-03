'use strict';

import * as Koa from 'koa';
import * as Router from 'koa-router';

// Local dependencies
import * as debug from './utils/debug';
import makeClientHandler from './ClientHandler';

import { Gpio } from 'pigpio';

// Events from the clients and how to handle them
const remoteControlServer = makeClientHandler({});

debug.green('Hello, world.');

const heater = new Gpio(14, { mode: Gpio.OUTPUT });

/**
 * Extract just the time component, in local timezone, in 24-hour format, from a Date
 */
function getTime(date = new Date()) {
  return date.toLocaleTimeString('en-US', { hour12: false });
}

var nightEnd = '07:30:00';
var nightStart = '20:00:00';

let heaterOn = false;
let lastHeaterOn: boolean;
let override: boolean | undefined;

const app = new Koa();
const router = new Router();

router.get('/on', async ctx => {
  override = true;
  ctx.body = '<html><body>Forcing fan <strong>on</strong> <i>until next program command</i></body></html>';
});

router.get('/off', async ctx => {
  override = false;
  ctx.body = '<html><body>Forcing fan <strong>off</strong> <i>until next program command</i></body></html>';
});

app.use(router.routes());

app.listen(80);

setInterval(async () => {
  const time = getTime();
  // console.log(time, nightEnd, nightStart, time < nightEnd, time > nightStart);

  const program = time < nightEnd || time > nightStart;

  if (override === undefined) heaterOn = program;
  else heaterOn = override;

  if (lastHeaterOn !== heaterOn) {
    console.log('Turning heater:', heaterOn ? 'on' : 'off');

    if (program === override) override = undefined;

    heater.digitalWrite(heaterOn ? 1 : 0);

    lastHeaterOn = heaterOn;
  }
}, 10 * 1000);
