import {EmeraldApi} from "../EmeraldApi";
import {WRONG_ORG, TEST_ORG} from "./commons";

jest.setTimeout(35000);

describe("SierraProjectClient", () => {
  let api: EmeraldApi;

  beforeAll(() => {
    api = EmeraldApi.devApi();
  });

  test('createProject permission denied for the user',  async () => {
    const client = api.sierraProject();

    try {
      await client.createProject({
        orgId: WRONG_ORG,
        name: "Test Project",
        description: "Project for using in tests",
      })
    } catch (e) {
      console.log("createProject error: ", e)
      expect((e as { code?: number }).code).toEqual(7); // 7: PERMISSION_DENIED
    }
  });

  test('listProjects on wrong org',  (done) => {
    const client = api.sierraProject();

    const call = client.listProjects({
      orgId: WRONG_ORG,
    })
    call
      .onData((data) => {
        console.log("listProjects", data);
        done(new Error(("Listed unknown org")));
      })
      .onError((error) => {
        expect((error as { code?: number }).code).toEqual(7); // 7: PERMISSION_DENIED
        done();
      })
  });

  test('listProjects',  (done) => {
    const client = api.sierraProject();

    const call = client.listProjects({
      orgId: TEST_ORG,
    })
    call
        .onData((data) => {
          console.log("listProjects", data);
          done();
        })
        .onError((error) => {
          done(error);
        })
  });

});