const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, before, test } = require("node:test");
const { createApp } = require("../backend/app");
const { openDatabase } = require("../backend/db");

const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "internship-portal-test-"));
const db = openDatabase(path.join(tempDirectory, "test.sqlite"));
const app = createApp({ db, adminToken: "test-admin-token", logger: { info() {}, error() {} } });
let server;
let baseUrl;
let internshipId;

const internshipPayload = {
  title: "Software Intern",
  company: "Example Studio",
  location: "Remote",
  category: "Engineering",
  stipend: "$1,000 / month",
  duration: "12 weeks",
  description: "Work with a friendly engineering team.",
  deadline: "2027-06-30",
  applicationUrl: "https://example.com/apply",
};

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
  fs.rmSync(tempDirectory, { recursive: true, force: true });
});

test("health endpoint reports healthy database", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, "ok");
});

test("internship management requires the admin token and validates input", async () => {
  const unauthorized = await fetch(`${baseUrl}/api/internships`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(internshipPayload),
  });
  assert.equal(unauthorized.status, 401);

  const invalid = await fetch(`${baseUrl}/api/internships`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer test-admin-token" },
    body: JSON.stringify({ ...internshipPayload, applicationUrl: "javascript:alert(1)" }),
  });
  assert.equal(invalid.status, 400);
  assert.ok((await invalid.json()).error.fields.applicationUrl);

  const created = await fetch(`${baseUrl}/api/internships`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer test-admin-token" },
    body: JSON.stringify(internshipPayload),
  });
  assert.equal(created.status, 201);
  internshipId = (await created.json()).item.id;

  const secondInternship = await fetch(`${baseUrl}/api/internships`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer test-admin-token" },
    body: JSON.stringify({ ...internshipPayload, title: "Platform Intern", company: "Second Studio" }),
  });
  assert.equal(secondInternship.status, 201);
});

test("search, filters, and pagination return matching records", async () => {
  const response = await fetch(`${baseUrl}/api/internships?q=Software&category=Engineering&location=Remote&limit=1`);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.items.length, 1);
  assert.equal(result.pagination.total, 1);
  assert.equal(result.items[0].title, "Software Intern");

  const firstPage = await fetch(`${baseUrl}/api/internships?category=Engineering&location=Remote&limit=1&page=1`);
  const firstPageResult = await firstPage.json();
  const secondPage = await fetch(`${baseUrl}/api/internships?category=Engineering&location=Remote&limit=1&page=2`);
  const paginated = await secondPage.json();
  assert.equal(paginated.pagination.total, 2);
  assert.equal(paginated.pagination.totalPages, 2);
  assert.equal(paginated.items.length, 1);
  assert.notEqual(paginated.items[0].id, firstPageResult.items[0].id);

  const invalidPage = await fetch(`${baseUrl}/api/internships?page=0`);
  assert.equal(invalidPage.status, 400);
});

test("applications persist and duplicate submissions are rejected", async () => {
  const payload = {
    internshipId,
    name: "Riya Example",
    email: "RIYA@example.com",
    phone: "+91 98765 43210",
    coverLetter: "I am excited to learn and contribute.",
  };
  const first = await fetch(`${baseUrl}/api/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal(first.status, 201);

  const duplicate = await fetch(`${baseUrl}/api/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal(duplicate.status, 409);

  const privateList = await fetch(`${baseUrl}/api/applications`, {
    headers: { Authorization: "Bearer test-admin-token" },
  });
  assert.equal(privateList.status, 200);
  const applications = await privateList.json();
  assert.equal(applications.items.length, 1);
  assert.equal(applications.items[0].email, "riya@example.com");
});

test("internship records can be updated and deleted", async () => {
  const headers = { "Content-Type": "application/json", Authorization: "Bearer test-admin-token" };
  const updated = await fetch(`${baseUrl}/api/internships/${internshipId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...internshipPayload, stipend: "$1,200 / month" }),
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).item.stipend, "$1,200 / month");

  const deleted = await fetch(`${baseUrl}/api/internships/${internshipId}`, { method: "DELETE", headers });
  assert.equal(deleted.status, 204);
  const noLongerPublic = await fetch(`${baseUrl}/api/internships/${internshipId}`);
  assert.equal(noLongerPublic.status, 404);
  const preservedApplication = await fetch(`${baseUrl}/api/applications`, {
    headers: { Authorization: "Bearer test-admin-token" },
  });
  assert.equal((await preservedApplication.json()).items[0].internshipTitle, "Software Intern");
});
