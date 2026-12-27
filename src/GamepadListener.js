import EventEmitter from 'tom32i-event-emitter.js/EventEmitter.js';
import GamepadHandler from './GamepadHandler.js';
import Loop from './Loop.js';

/**
 * Gamepad Listener
 */
export default class GamepadListener extends EventEmitter {
    constructor(options = {}, mappings = []) {
        super();

        if (typeof navigator.getGamepads !== 'function') {
            throw new Error('This browser does not support gamepad API.');
        }

        this.options = options;
        this.mappings = mappings;
        this.onAxis = this.onAxis.bind(this);

        this.update = this.update.bind(this);
        this.start = this.start.bind(this);
        this.stop = this.stop.bind(this);
        this.discover = this.discover.bind(this);
        this.onButton = this.onButton.bind(this);

        this.handlers = new Array(4).fill(null);
        this.loop = new Loop(this.update);

        window.addEventListener('error', this.stop);
    }

    start() {
        this.loop.start();
    }

    stop() {
        this.loop.stop();
    }

    /**
     * Update
     */
    update() {
        const gamepads = navigator.getGamepads();

        this.discover(gamepads[0], 0);
        this.discover(gamepads[1], 1);
        this.discover(gamepads[2], 2);
        this.discover(gamepads[3], 3);
    }

    discover(gamepad, index) {
        const handler = this.handlers[index];

        if (handler && (
            !gamepad ||
            handler.gamepad.id !== gamepad.id ||
            handler.buttons.length !== gamepad.buttons.length ||
            handler.axes.length !== gamepad.axes.length
        )) {
            this.removeGamepad(index);
        }

        if (gamepad) {
            if (this.handlers[index] === null) {
                this.registerHandler(index, gamepad);
            }

            this.handlers[index].update(gamepad);
        }
    }

    /**
     * Add gamepad
     *
     * @param {Number} index
     * @param {Gamepad} gamepad
     */
    registerHandler(index, gamepad) {
        const mapping = this.getMapping(gamepad);
        const handler = new GamepadHandler(index, gamepad, this.options, mapping);

        this.handlers[index] = handler;

        handler.addEventListener('axis', this.onAxis);
        handler.addEventListener('button', this.onButton);

        const event = { index, gamepad, mapping: mapping?.name || null };

        this.emit('gamepad:connected', event);
        this.emit(`gamepad:${index}:connected`, event);
    }

    getMapping(gamepad) {
        return this.mappings.find(mapping => mapping?.match(gamepad)) || null;
    }

    /**
     * Remove gamepad
     *
     * @param {Number} index
     */
    removeGamepad(index) {
        const handler = this.handlers[index];

        handler.removeEventListener('axis', this.onAxis);
        handler.removeEventListener('button', this.onButton);

        this.handlers[index] = null;

        this.emit('gamepad:disconnected', { index });
        this.emit(`gamepad:${index}:disconnected`, { index });
    }

    /**
     * On axis
     *
     * @param {Event} event
     */
    onAxis(event) {
        const { index } = event.detail;

        this.emit('gamepad:axis', event.detail);
        this.emit(`gamepad:${index}:axis`, event.detail);
        this.emit(`gamepad:${index}:axis:${event.detail.axis}`, event.detail);
    }

    /**
     * On button
     *
     * @param {Event} event
     */
    onButton(event) {
        const { index } = event.detail;

        this.emit('gamepad:button', event.detail);
        this.emit(`gamepad:${index}:button`, event.detail);
        this.emit(`gamepad:${index}:button:${event.detail.button}`, event.detail);
    }
}
