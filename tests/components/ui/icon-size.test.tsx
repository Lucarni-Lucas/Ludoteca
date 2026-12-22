import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { iconSize } from "@/components/ui/icon-size";
import { CloseIcon } from "@/components/ui/icons";

describe("iconSize", () => {
  it("pasa los px del diseño a rem, y deja los px en los atributos", () => {
    const size = 18;

    const props = iconSize(size);

    expect(props).toEqual({ width: 18, height: 18, "data-icon": true, style: { "--icon-size": "1.125rem" } });
  });

  it("llega al dibujo, para que lo lea la regla de globals.css", () => {
    const size = 14;

    const { container } = render(<CloseIcon size={size} />);

    const icon = container.querySelector("svg[data-icon]");
    expect(icon).toHaveAttribute("width", "14");
    expect(icon).toHaveStyle({ "--icon-size": "0.875rem" });
  });
});
