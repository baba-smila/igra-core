import $ from 'jquery';
import { SketchPane } from '@igrajs/core/sketchpane/index.js';
import '../../assets/scss/rcontrol.scss';
import { documentReady } from '@igrajs/core/dom.js';

await documentReady();

let pane = new SketchPane();

await pane.connect();

$('.loader').hide();
