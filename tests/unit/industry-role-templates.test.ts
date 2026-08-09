import { describe, expect, it } from "vitest";
import { permissionKeys } from "@/lib/permissions";
import {
  defaultIndustryRoleTemplate,
  findIndustryRoleTemplate,
  getIndustryRoleTemplates,
  industryProfileKeys,
} from "@/shared/security/industry-role-templates";

describe("industry role templates", () => {
  it.each(industryProfileKeys)("provides complete, unique templates for %s", (industry) => {
    const templates = getIndustryRoleTemplates(industry);
    const keys = templates.map((template) => template.key);

    expect(templates.length).toBeGreaterThanOrEqual(4);
    expect(new Set(keys).size).toBe(keys.length);
    expect(defaultIndustryRoleTemplate(industry)).toBeTruthy();

    for (const template of templates) {
      expect(findIndustryRoleTemplate(industry, template.key)).toEqual(template);
      for (const permission of permissionKeys) {
        expect(typeof template.permissions[permission]).toBe("boolean");
      }
    }
  });

  it("does not accept a job template from another industry", () => {
    expect(findIndustryRoleTemplate("RETAIL", "pharmacy.pharmacist")).toBeNull();
  });

  it("keeps tenant administration tenant-scoped", () => {
    const admin = findIndustryRoleTemplate("GENERAL", "common.tenant-admin");
    expect(admin?.role).toBe("ADMIN");
    expect(admin?.defaultScope).toBe("TENANT");
    expect(admin?.permissions.users).toBe(true);
    expect(admin?.permissions.settings).toBe(true);
  });
});
