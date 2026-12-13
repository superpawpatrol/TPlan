import { describe, expect, it } from "vitest";
import {
  ErreurConfiguration,
  lireSourcesCalendrier,
  URL_CALENDRIER_SCOLAIRE_PAR_DEFAUT,
  URL_JOURS_FERIES_PAR_DEFAUT,
} from "@/lib/config";

describe("lireSourcesCalendrier", () => {
  it("utilise les sources officielles par défaut", () => {
    expect(lireSourcesCalendrier({})).toEqual({
      urlJoursFeries: URL_JOURS_FERIES_PAR_DEFAUT,
      urlCalendrierScolaire: URL_CALENDRIER_SCOLAIRE_PAR_DEFAUT,
    });
  });

  it("accepte des URL personnalisées", () => {
    const sources = lireSourcesCalendrier({
      URL_JOURS_FERIES: "http://localhost:4010/jours-feries",
      URL_CALENDRIER_SCOLAIRE: "http://localhost:4010/records",
    });
    expect(sources.urlJoursFeries).toBe("http://localhost:4010/jours-feries");
    expect(sources.urlCalendrierScolaire).toBe("http://localhost:4010/records");
  });

  it("refuse une URL invalide ou d'un autre protocole", () => {
    expect(() => lireSourcesCalendrier({ URL_JOURS_FERIES: "pas une url" })).toThrow(
      ErreurConfiguration,
    );
    expect(() =>
      lireSourcesCalendrier({ URL_CALENDRIER_SCOLAIRE: "ftp://exemple.test" }),
    ).toThrow(ErreurConfiguration);
  });
});
