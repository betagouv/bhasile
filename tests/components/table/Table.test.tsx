import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Table } from "@/components/table/Table";
import { TableLabelCell } from "@/components/table/TableLabelCell";
import { TableSectionRow } from "@/components/table/TableSectionRow";

const scrollHorizontallyTo = (element: HTMLElement, scrollLeft: number) => {
  Object.defineProperty(element, "scrollLeft", {
    value: scrollLeft,
    configurable: true,
  });
  fireEvent.scroll(element);
};

describe("Table", () => {
  it("rend les en-têtes textuels en th et les en-têtes tels quels", () => {
    render(
      <Table
        ariaLabelledBy="table"
        headings={[
          "Libellé",
          <th key="custom" scope="col" data-testid="custom-heading">
            2025
          </th>,
        ]}
      />
    );

    expect(
      screen.getByRole("columnheader", { name: "Libellé" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("custom-heading")).toHaveTextContent("2025");
  });

  it("marque le tableau comme défilé une fois le scroll horizontal entamé", () => {
    render(
      <Table ariaLabelledBy="table" headings={["A", "B"]} stickFirstColumn />
    );
    const table = screen.getByRole("table");
    const scrollableArea = table.parentElement as HTMLElement;

    expect(table).not.toHaveAttribute("data-scrolled");

    scrollHorizontallyTo(scrollableArea, 50);
    expect(table).toHaveAttribute("data-scrolled");

    scrollHorizontallyTo(scrollableArea, 0);
    expect(table).not.toHaveAttribute("data-scrolled");
  });

  it("transmet la largeur de la première colonne et le nombre de colonnes de valeurs", () => {
    render(
      <Table
        ariaLabelledBy="table"
        headings={["Libellé", "2024", "2025"]}
        firstColumnWidth="18rem"
        stickFirstColumn
      />
    );
    const table = screen.getByRole("table");

    expect(table.style.getPropertyValue("--first-column-width")).toBe("18rem");
    expect(table.style.getPropertyValue("--value-columns")).toBe("2");
  });
});

describe("TableSectionRow", () => {
  it("étend le titre de section sur le nombre de colonnes reçu", () => {
    render(
      <table>
        <tbody>
          <TableSectionRow label="Budget" columnsCount={4} />
        </tbody>
      </table>
    );

    expect(screen.getByRole("cell", { name: "Budget" })).toHaveAttribute(
      "colspan",
      "4"
    );
  });
});

describe("TableLabelCell", () => {
  it("n'ajoute pas de ligne vide sans sous-libellé", () => {
    render(
      <table>
        <tbody>
          <tr>
            <TableLabelCell label="Dotation demandée" />
          </tr>
        </tbody>
      </table>
    );

    const cell = screen.getByRole("cell", { name: "Dotation demandée" });
    expect(cell.children).toHaveLength(1);
  });

  it("affiche le sous-libellé sous le libellé", () => {
    render(
      <table>
        <tbody>
          <tr>
            <TableLabelCell label="Résultat net" subLabel="par l'opérateur" />
          </tr>
        </tbody>
      </table>
    );

    expect(screen.getByText("par l'opérateur")).toBeInTheDocument();
  });
});
