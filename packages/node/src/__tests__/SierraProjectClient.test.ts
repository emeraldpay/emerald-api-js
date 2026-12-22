import * as grpc from "@grpc/grpc-js";
import {ProjectService} from "../generated/sierra_grpc_pb";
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
 * Runs the client against a gRPC server in the same process, so it doesn't need access to the actual API
 */
describe("SierraProjectClient", () => {
    const getProject = jest.fn();
    const updateProject = jest.fn();

    let server: grpc.Server;
    let client: SierraProjectClient;

    beforeAll(async () => {
        server = new grpc.Server();
        server.addService(ProjectService, {
            createProject: jest.fn(),
            listProjects: jest.fn(),
            getProject,
            updateProject,
        });
        const port = await new Promise<number>((resolve, reject) => {
            server.bindAsync("127.0.0.1:0", grpc.ServerCredentials.createInsecure(),
                (error, port) => error ? reject(error) : resolve(port));
        });
        client = new SierraProjectClient(`127.0.0.1:${port}`, grpc.credentials.createInsecure(), []);
    });

    beforeEach(() => {
        getProject.mockReset();
        updateProject.mockReset();
    });

    afterAll(() => {
        client.client.close();
        server.forceShutdown();
    });

    test("getProject sends the ids and returns the project", async () => {
        getProject.mockImplementation((_call, callback) => callback(null, response));

        await expect(client.getProject(ids)).resolves.toEqual(project);

        const request: sierra_message_pb.GetProjectRequest = getProject.mock.calls[0][0].request;
        expect(request.getOrgId()).toBe(ids.orgId);
        expect(request.getProjectId()).toBe(ids.projectId);
    });

    test("updateProject sends only the provided fields and returns the project", async () => {
        updateProject.mockImplementation((_call, callback) => callback(null, response));

        await expect(client.updateProject({...ids, name: "Test"})).resolves.toEqual(project);

        const request: sierra_message_pb.UpdateProjectRequest = updateProject.mock.calls[0][0].request;
        expect(request.getOrgId()).toBe(ids.orgId);
        expect(request.getProjectId()).toBe(ids.projectId);
        expect(request.getName()).toBe("Test");
        expect(request.getUpdateMask()?.getPathsList()).toEqual(["name"]);
    });

    test("a server error rejects the promise", async () => {
        const error = {code: grpc.status.NOT_FOUND, details: "test error"};
        getProject.mockImplementation((_call, callback) => callback(error));
        updateProject.mockImplementation((_call, callback) => callback(error));

        await expect(client.getProject(ids)).rejects.toMatchObject(error);
        await expect(client.updateProject({...ids, name: "Test"})).rejects.toMatchObject(error);
    });
});
