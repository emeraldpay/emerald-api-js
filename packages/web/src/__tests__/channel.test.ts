import {ClientReadableStream} from "grpc-web";
import {createPublisher} from "../channel";

/**
 * A stream that records the listeners and lets to emit events to them
 */
class FakeStream {
    readonly listeners: Array<[string, (...args: unknown[]) => void]> = [];
    cancelled = false;

    on(eventType: string, callback: (...args: unknown[]) => void): FakeStream {
        this.listeners.push([eventType, callback]);
        return this;
    }

    cancel(): void {
        this.cancelled = true;
    }

    emit(eventType: string, ...args: unknown[]): void {
        this.listeners
            .filter(([type]) => type === eventType)
            .forEach(([, callback]) => callback(...args));
    }
}

function asReader(stream: FakeStream): ClientReadableStream<string> {
    return stream as unknown as ClientReadableStream<string>;
}

describe("createPublisher", () => {

    test("emits data until cancelled", () => {
        const stream = new FakeStream();
        const data: string[] = [];

        createPublisher(asReader(stream), (value: string) => value.toUpperCase())
            .onData((value) => data.push(value));

        stream.emit("data", "first");

        expect(data).toEqual(["FIRST"]);
    });

    test("cancel aborts the underlying stream", () => {
        const stream = new FakeStream();

        const publisher = createPublisher(asReader(stream), (value: string) => value);

        publisher.cancel();

        expect(stream.cancelled).toBe(true);
    });

    test("ignores events after cancel", () => {
        const stream = new FakeStream();
        const data = jest.fn();
        const error = jest.fn();
        const closed = jest.fn();

        const publisher = createPublisher(asReader(stream), (value: string) => value)
            .onData(data)
            .onError(error)
            .finally(closed);

        publisher.cancel();

        stream.emit("data", "late");
        stream.emit("error", {code: 1, message: "cancelled"});
        stream.emit("end");

        expect(data).not.toHaveBeenCalled();
        expect(error).not.toHaveBeenCalled();
        expect(closed).not.toHaveBeenCalled();
    });
});
