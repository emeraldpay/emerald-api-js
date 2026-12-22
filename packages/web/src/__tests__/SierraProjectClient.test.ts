import {WebChannel} from "../channel";
import {emeraldCredentials} from "../credentials";
import * as sierra_message_pb from "../generated/sierra.message_pb";
import {SierraProjectClient} from "../wrapped/SierraProjectClient";

const ids = {
    orgId: "cafe0000-0000-4000-a000-000000000000",
    projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59",
};

const response = new sierra_message_pb.Project()
    .setOrgId(ids.orgId)
    .setProjectId(ids.projectId)
    .setName("Test")
    .setDescription("Test project")
    .setCreatedAt(1700000000000);

const project = {
    ...ids,
    name: "Test",
    description: "Test project",
    createdAt: new Date(1700000000000),
};

/**
 * Replaces the calls of the generated gRPC stub, so it doesn't need access to the actual API
 */
describe("SierraProjectClient", () => {
    // just a random token, doesn't exist
    const credentials = emeraldCredentials("http://localhost", "emrld_yKb3jXMKRJLUWFzL7wPrktkherocZCBy7W6qZH");
    const client = new SierraProjectClient("http://localhost", new WebChannel(), credentials);

    // the stub methods are overloaded, and the type of the spy is for the callback version
    const getProject = jest.spyOn(client.client, "getProject") as unknown as jest.Mock;
    const updateProject = jest.spyOn(client.client, "updateProject") as unknown as jest.Mock;

    beforeEach(() => {
        getProject.mockReset();
        updateProject.mockReset();
    });

    test("getProject sends the ids and returns the project", async () => {
        getProject.mockResolvedValue(response);

        await expect(client.getProject(ids)).resolves.toEqual(project);

        const request: sierra_message_pb.GetProjectRequest = getProject.mock.calls[0][0];
        expect(request.getOrgId()).toBe(ids.orgId);
        expect(request.getProjectId()).toBe(ids.projectId);
    });

    test("updateProject sends only the provided fields and returns the project", async () => {
        updateProject.mockResolvedValue(response);

        await expect(client.updateProject({...ids, name: "Test"})).resolves.toEqual(project);

        const request: sierra_message_pb.UpdateProjectRequest = updateProject.mock.calls[0][0];
        expect(request.getOrgId()).toBe(ids.orgId);
        expect(request.getProjectId()).toBe(ids.projectId);
        expect(request.getName()).toBe("Test");
        expect(request.getUpdateMask()?.getPathsList()).toEqual(["name"]);
    });

    test("a server error rejects the promise", async () => {
        const error = {code: 5, message: "test error"}; // 5: NOT_FOUND
        getProject.mockRejectedValue(error);
        updateProject.mockRejectedValue(error);

        await expect(client.getProject(ids)).rejects.toMatchObject(error);
        await expect(client.updateProject({...ids, name: "Test"})).rejects.toMatchObject(error);
    });
});
