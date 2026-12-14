import { act, fireEvent, render, screen } from "@testing-library/react";
import { createAnnouncementApiRead } from "tests/test-utils/factories/announcement.factory";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnnouncementsCarousel } from "@/app/(authenticated)/(with-menu)/_components/AnnouncementsCarousel";
import { SLIDE_ANIMATION_DURATION_MS } from "@/app/hooks/useCarousel";
import { AnnouncementApiRead } from "@/schemas/api/announcement.schema";

const announcements = ["Alpha", "Bravo", "Charlie"].map((content, index) =>
  createAnnouncementApiRead({ id: index + 1, content })
);

const renderCarousel = (
  items: AnnouncementApiRead[] = announcements
): ReturnType<typeof render> =>
  render(<AnnouncementsCarousel announcements={items} />);

const getRegion = (): HTMLElement =>
  screen.getByRole("region", { name: "Annonces" });

const activeSlideText = (): string =>
  screen
    .getByRole("group")
    .querySelector('[aria-hidden="false"]')
    ?.textContent?.trim() ?? "";

describe("AnnouncementsCarousel", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("affiche la première annonce et le compteur", () => {
    renderCarousel();

    expect(activeSlideText()).toBe("Alpha");
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  it("passe à la announcement suivante au clic sur le bouton suivant", () => {
    renderCarousel();

    fireEvent.click(screen.getByRole("button", { name: "Annonce suivante" }));

    expect(activeSlideText()).toBe("Bravo");
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
  });

  it("navigue avec la flèche droite du clavier", () => {
    renderCarousel();

    fireEvent.keyDown(getRegion(), { key: "ArrowRight" });

    expect(activeSlideText()).toBe("Bravo");
  });

  it("boucle vers la première annonce après la dernière", () => {
    renderCarousel();
    const region = getRegion();

    fireEvent.keyDown(region, { key: "ArrowRight" });
    fireEvent.keyDown(region, { key: "ArrowRight" });
    fireEvent.keyDown(region, { key: "ArrowRight" });

    expect(activeSlideText()).toBe("Alpha");
  });

  it("boucle vers la dernière annonce avec la flèche gauche depuis la première", () => {
    renderCarousel();

    fireEvent.keyDown(getRegion(), { key: "ArrowLeft" });

    expect(activeSlideText()).toBe("Charlie");
  });

  it("n'interprète pas le HTML glissé dans le Markdown", () => {
    renderCarousel([
      createAnnouncementApiRead({ content: "<strong>Alerte</strong>" }),
    ]);

    expect(activeSlideText()).toBe("<strong>Alerte</strong>");
  });

  it("masque les contrôles quand il n'y a qu'une seule annonce", () => {
    renderCarousel([createAnnouncementApiRead({ content: "Seule" })]);

    expect(
      screen.queryByRole("button", { name: "Annonce suivante" })
    ).not.toBeInTheDocument();
    expect(activeSlideText()).toBe("Seule");
  });

  it("fait glisser la slide entrante depuis la droite et la sortante vers la gauche au suivant", () => {
    const { container } = renderCarousel();

    fireEvent.click(screen.getByRole("button", { name: "Annonce suivante" }));

    expect(
      container.querySelector(".animate-slide-in-right")
    ).toBeInTheDocument();
    expect(
      container.querySelector(".animate-slide-out-left")
    ).toBeInTheDocument();
  });

  it("inverse le sens de glissement au précédent", () => {
    const { container } = renderCarousel();

    fireEvent.click(screen.getByRole("button", { name: "Annonce précédente" }));

    expect(
      container.querySelector(".animate-slide-in-left")
    ).toBeInTheDocument();
    expect(
      container.querySelector(".animate-slide-out-right")
    ).toBeInTheDocument();
  });

  it("masque la slide sortante une fois la durée d'animation écoulée", () => {
    vi.useFakeTimers();
    const { container } = renderCarousel();

    fireEvent.click(screen.getByRole("button", { name: "Annonce suivante" }));
    act(() => {
      vi.advanceTimersByTime(SLIDE_ANIMATION_DURATION_MS);
    });

    expect(container.querySelector(".animate-slide-out-left")).toBeNull();
    expect(container.querySelectorAll(".invisible")).toHaveLength(2);
  });
});
