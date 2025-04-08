import $ from 'jquery';
import { SketchPane } from '@core/sketchpane/index.js';
import '../../assets/scss/rcontrol.scss';
import { documentReady } from '@core/dom.js';

await documentReady();

let pane = new SketchPane();

await pane.connect();

$('.loader').hide();
