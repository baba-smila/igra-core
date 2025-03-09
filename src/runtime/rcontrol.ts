import $ from 'jquery';
import { SketchPane } from './sketch-pane/index.js';
import '../../assets/scss/rcontrol.scss';
import { documentReady } from '@core/dom.js';

await documentReady();

let pane = new SketchPane({});

await pane.init();

$('.loader').hide();
