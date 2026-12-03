import {EmeraldApi} from "../EmeraldApi";
import {TEST_ORG} from "./commons";

jest.setTimeout(35000);

describe("SierraOrgClient", () => {
  let api: EmeraldApi;

  beforeAll(() => {
    api = EmeraldApi.devApi();
  });

  test('getOrg',  async () => {
    const client = api.sierraOrg;

    const actual  = await client.getOrg({
      orgId: TEST_ORG,
    })
    expect(actual).toBeDefined();
  });

});