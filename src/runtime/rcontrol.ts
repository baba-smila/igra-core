import $ from 'jquery';
import { SketchPane } from '@igrajs/core/sketchpane/index.js';
import '../../assets/scss/rcontrol.scss';
import { documentReady } from '@igrajs/core/dom.js';

await documentReady();

let pane = new SketchPane(`http://${window.location.hostname}:${CONFIG.backend.port}`);

await pane.connect();

$('.loader').hide();
