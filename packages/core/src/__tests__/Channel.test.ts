import { Channel, ConnectivityState, alwaysResubscribe, alwaysRetry } from '../Channel';
import { ManagedPublisher, Publisher } from '../Publisher';

const readyChannel: Channel = {
  getState: () => ConnectivityState.READY,
  watch: () => {},
};

/**
 * A remote call that hands out a new stream for each (re)subscription, so the test can drive each of them
 */
function fakeCall(): { call: (request: string) => Publisher<string>; streams: ManagedPublisher<string>[] } {
  const streams: ManagedPublisher<string>[] = [];

  return {
    call: () => {
      const stream = new ManagedPublisher<string>();
      streams.push(stream);
      return stream;
    },
    streams,
  };
}

// a resubscription happens after 100ms (reconnect) + 1000ms (wait for a ready channel)
const RESUBSCRIBE_DELAY = 1100;

describe('alwaysResubscribe', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('subscribes again when the server ends the stream', () => {
    const { call, streams } = fakeCall();
    const data: string[] = [];
    const closed = jest.fn();

    alwaysResubscribe(readyChannel, call, 'request', 3)
      .onData((value) => data.push(value))
      .finally(closed);

    expect(streams.length).toBe(1);

    streams[0].emitData('first');
    streams[0].emitClosed();

    jest.advanceTimersByTime(RESUBSCRIBE_DELAY);

    expect(streams.length).toBe(2);

    streams[1].emitData('second');

    expect(data).toEqual(['first', 'second']);
    expect(closed).not.toHaveBeenCalled();
  });

  test('stops after the allowed retries when the stream keeps ending without data', () => {
    const { call, streams } = fakeCall();
    const error = jest.fn();

    alwaysResubscribe(readyChannel, call, 'request', 2).onError(error);

    streams[0].emitClosed();
    jest.advanceTimersByTime(RESUBSCRIBE_DELAY);

    expect(streams.length).toBe(2);

    streams[1].emitClosed();
    jest.advanceTimersByTime(RESUBSCRIBE_DELAY * 3);

    expect(streams.length).toBe(2);
    expect(error).toHaveBeenCalledTimes(1);
  });

  test('does not subscribe again after cancel', () => {
    const { call, streams } = fakeCall();

    const subscription = alwaysResubscribe(readyChannel, call, 'request', 3);

    subscription.cancel();
    streams[0].emitClosed();

    jest.advanceTimersByTime(RESUBSCRIBE_DELAY * 3);

    expect(streams.length).toBe(1);
  });

  test('does not report an error when cancelled while waiting to subscribe again', () => {
    const { call, streams } = fakeCall();
    const error = jest.fn();

    // with a single retry, the end uses it up, so the next attempt would give up with an error
    const subscription = alwaysResubscribe(readyChannel, call, 'request', 1).onError(error);

    streams[0].emitClosed();
    subscription.cancel();

    jest.advanceTimersByTime(RESUBSCRIBE_DELAY * 3);

    expect(streams.length).toBe(1);
    expect(error).not.toHaveBeenCalled();
  });
});

describe('alwaysRetry', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('closes when the server ends the stream', () => {
    const { call, streams } = fakeCall();
    const closed = jest.fn();

    alwaysRetry(readyChannel, call, 'request', 3).finally(closed);

    streams[0].emitData('first');
    streams[0].emitClosed();

    jest.advanceTimersByTime(RESUBSCRIBE_DELAY * 3);

    expect(streams.length).toBe(1);
    expect(closed).toHaveBeenCalledTimes(1);
  });
});
