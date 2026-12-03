import {EmeraldApi} from "../EmeraldApi";
import {TEST_ORG} from "./commons";

jest.setTimeout(35000);

describe("SierraStatClient", () => {
  let api: EmeraldApi;

  beforeAll(() => {
    api = EmeraldApi.devApi();
  });

  test('getRequestCount', (done) => {
    const client = api.sierraStat;

    const call = client.getRequestCount({
      orgId: TEST_ORG,
    })
    call
      .onData((data) => {
        console.log("requestCount", data);
        call.cancel();
        done();
      })
      .onError((error) => {
        call.cancel();
        console.log("cancel: ", error.message);
        done(error);
      })
      .finally(() => {
        console.log("stream ended");
        done();
      });
  });

  test('getTokenStat', (done) => {
    const client = api.sierraStat;

    const call = client.getTokenStat({
      orgId: TEST_ORG,
    })
    call
      .onData((data) => {
        console.log("tokenStat", data);
        call.cancel();
        done();
      })
      .onError((error) => {
        call.cancel();
        console.log("cancel: ", error.message);
        done(error);
      })
      .finally(() => {
        console.log("stream ended");
        done();
      });
  });

  test('subscribeLogs', (done) => {
    const client = api.sierraStat;

    const call = client.subscribeLogs({
      orgId: TEST_ORG,
    })
    call
      .onData((data) => {
        console.log("log", data);
        call.cancel();
        done();
      })
      .onError((error) => {
        call.cancel();
        console.log("cancel: ", error.message);
        done(error);
      })
      .finally(() => {
        console.log("stream ended");
        done();
      });
  });
});