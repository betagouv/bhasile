import Button from "@codegouvfr/react-dsfr/Button";
import { ReactElement, ReactNode } from "react";

export const CockpitGroup = ({
  title,
  level,
  onRename,
  children,
}: Props): ReactElement => {
  const Heading = level;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Heading
          className={`mb-0 text-title-blue-france ${HEADING_CLASSES[level]}`}
        >
          {title}
        </Heading>
        {onRename && (
          <Button
            priority="tertiary no outline"
            size="small"
            iconId="fr-icon-edit-line"
            onClick={onRename}
          >
            Renommer
          </Button>
        )}
      </div>
      {children}
    </section>
  );
};

const HEADING_CLASSES = {
  h3: "fr-h6",
  h4: "text-lg font-bold",
  h5: "text-base font-bold",
};

type Props = {
  title: string;
  level: keyof typeof HEADING_CLASSES;
  onRename?: () => void;
  children: ReactNode;
};
