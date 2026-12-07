import { ReactElement } from "react";

import { DownloadLink } from "@/components/DownloadLink";
import { FilesTab } from "@/types/ressources.type";

export const FilesTabPanel = ({ tab }: Props): ReactElement[] => {
  return tab.sections.map((section, index) => (
    <div
      key={section.id}
      className={index > 0 ? "border-t border-default-grey pt-6 mt-6" : ""}
    >
      {section.title && (
        <h4 className="mb-8 text-lg text-title-blue-france">{section.title}</h4>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {section.links.map((link) => (
          <DownloadLink key={link.href} link={link} />
        ))}
      </div>
    </div>
  ));
};

type Props = {
  tab: FilesTab;
};
