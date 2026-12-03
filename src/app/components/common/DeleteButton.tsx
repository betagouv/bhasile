import Button from "@codegouvfr/react-dsfr/Button";

import { cn } from "@/app/utils/classname.util";

export const DeleteButton = ({
  className,
  onClick,
  size = "medium",
  backgroundColor = "white",
  title = "Supprimer",
}: Props) => {
  return (
    <Button
      iconId="fr-icon-delete-bin-line"
      priority="tertiary no outline"
      className={cn(
        "rounded-full",
        BACKGROUND_CLASSES[backgroundColor],
        className
      )}
      title={title}
      onClick={onClick}
      type="button"
      size={size}
    />
  );
};

const BACKGROUND_CLASSES = {
  white: "bg-white!",
  grey: "bg-gray-100!",
  blue: "bg-action-low-blue-france!",
};

type Props = {
  className?: string;
  onClick: (e: React.MouseEvent) => void;
  size?: "small" | "medium";
  backgroundColor?: keyof typeof BACKGROUND_CLASSES;
  title?: string;
};
