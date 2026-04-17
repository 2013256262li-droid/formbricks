"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EyeIcon, LinkIcon, SquarePenIcon } from "lucide-react";
import toast from "react-hot-toast";
import { TUserLocale } from "@formbricks/types/user";
import { cn } from "@/lib/cn";
import { timeSince } from "@/lib/time";
import { formatDateForDisplay } from "@/lib/utils/datetime";
import { copySurveyLink } from "@/modules/survey/lib/client-utils";
import { SurveyTypeIndicator } from "@/modules/survey/list/components/survey-type-indicator";
import { TSurvey } from "@/modules/survey/list/types/surveys";
import { SurveyStatusIndicator } from "@/modules/ui/components/survey-status-indicator";
import { Button } from "@/modules/ui/components/button";
import { EditPublicSurveyAlertDialog } from "@/modules/survey/components/edit-public-survey-alert-dialog";
import { SurveyDropDownMenu } from "./survey-dropdown-menu";

interface SurveyCardProps {
  survey: TSurvey;
  environmentId: string;
  isReadOnly: boolean;
  publicDomain: string;
  deleteSurvey: (surveyId: string) => void;
  locale: TUserLocale;
  onSurveysCopied?: () => void;
  onStatusClick?: (status: string) => void;
}

export const SurveyCard = ({
  survey,
  environmentId,
  isReadOnly,
  publicDomain,
  deleteSurvey,
  locale,
  onSurveysCopied,
  onStatusClick,
}: SurveyCardProps) => {
  const { t } = useTranslation();
  const [isCautionDialogOpen, setIsCautionDialogOpen] = useState(false);

  const surveyStatusLabel = (() => {
    switch (survey.status) {
      case "inProgress":
        return t("common.in_progress");
      case "completed":
        return t("common.completed");
      case "draft":
        return t("common.draft");
      case "paused":
        return t("common.paused");
      default:
        return undefined;
    }
  })();

  const isSurveyCreationDeletionDisabled = isReadOnly;

  const linkHref = useMemo(() => {
    return survey.status === "draft"
      ? `/environments/${environmentId}/surveys/${survey.id}/edit`
      : `/environments/${environmentId}/surveys/${survey.id}/summary`;
  }, [survey.status, survey.id, environmentId]);

  const isDraftAndReadOnly = survey.status === "draft" && isReadOnly;
  const isSingleUseEnabled = survey.singleUse?.enabled ?? false;
  const surveyLink = useMemo(() => publicDomain + "/s/" + survey.id, [survey.id, publicDomain]);

  const handleEditClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (survey.responseCount > 0) {
      setIsCautionDialogOpen(true);
    } else {
      window.location.href = `/environments/${environmentId}/surveys/${survey.id}/edit`;
    }
  };

  const handlePreviewClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSingleUseEnabled) {
      const previewUrl = surveyLink + "?preview=true";
      window.open(previewUrl, "_blank");
    }
  };

  const handleCopyLinkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSingleUseEnabled) {
      try {
        const copiedLink = copySurveyLink(surveyLink);
        navigator.clipboard.writeText(copiedLink);
        toast.success(t("common.copied_to_clipboard"));
      } catch (error) {
        toast.error(t("environments.surveys.summary.failed_to_copy_link"));
      }
    }
  };

  const handleStatusClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onStatusClick) {
      onStatusClick(survey.status);
    }
  };

  const StatusBadge = (
    <button
      type="button"
      onClick={handleStatusClick}
      className={cn(
        "col-span-1 flex w-fit items-center gap-2 whitespace-nowrap rounded-full py-1 pl-1 pr-2 text-sm text-slate-800 transition-all hover:opacity-80",
        surveyStatusLabel === "In Progress" && "bg-emerald-50",
        surveyStatusLabel === "Completed" && "bg-slate-200",
        surveyStatusLabel === "Draft" && "bg-slate-100",
        surveyStatusLabel === "Paused" && "bg-slate-100",
        onStatusClick && "cursor-pointer"
      )}>
      <SurveyStatusIndicator status={survey.status} /> {surveyStatusLabel}{" "}
    </button>
  );

  const ActionButtons = (
    <div className="col-span-1 flex items-center justify-end gap-1">
      {!isSurveyCreationDeletionDisabled && (
        <Button
          variant="ghost"
          size="icon"
          onClick={handleEditClick}
          className="h-8 w-8"
          title={t("common.edit")}>
          <SquarePenIcon className="h-4 w-4" />
        </Button>
      )}
      {survey.type === "link" && survey.status !== "draft" && (
        <>
          <Button
            variant="ghost"
            size="icon"
            onClick={handlePreviewClick}
            className={cn("h-8 w-8", isSingleUseEnabled && "opacity-50 cursor-not-allowed")}
            disabled={isSingleUseEnabled}
            title={t("common.preview_survey")}>
            <EyeIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleCopyLinkClick}
            className={cn("h-8 w-8", isSingleUseEnabled && "opacity-50 cursor-not-allowed")}
            disabled={isSingleUseEnabled}
            title={t("common.copy_link")}>
            <LinkIcon className="h-4 w-4" />
          </Button>
        </>
      )}
    </div>
  );

  const CardContent = (
    <>
      <div
        className={cn(
          "grid w-full grid-cols-9 place-items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 pr-4 shadow-sm transition-colors ease-in-out",
          !isDraftAndReadOnly && "hover:border-slate-400"
        )}>
        <div className="col-span-2 flex max-w-full items-center justify-self-start text-sm font-medium text-slate-900">
          <div className="w-full truncate">{survey.name}</div>
        </div>
        {StatusBadge}
        <div className="col-span-1 max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-sm text-slate-600">
          {survey.responseCount}
        </div>
        <div className="col-span-1 flex justify-between">
          <SurveyTypeIndicator type={survey.type} />
        </div>
        <div className="col-span-1 max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-sm text-slate-600">
          {formatDateForDisplay(survey.createdAt, locale)}
        </div>
        <div className="col-span-1 max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-sm text-slate-600">
          {timeSince(survey.updatedAt.toString(), locale)}
        </div>
        <div className="col-span-1 max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-sm text-slate-600">
          {survey.creator ? survey.creator.name : "-"}
        </div>
        {ActionButtons}
      </div>
      <button className="absolute right-3 top-3.5" onClick={(e) => e.stopPropagation()}>
        <SurveyDropDownMenu
          survey={survey}
          key={`surveys-${survey.id}`}
          environmentId={environmentId}
          publicDomain={publicDomain}
          disabled={isDraftAndReadOnly}
          isSurveyCreationDeletionDisabled={isSurveyCreationDeletionDisabled}
          deleteSurvey={deleteSurvey}
          onSurveysCopied={onSurveysCopied}
        />
      </button>
    </>
  );

  return (
    <div className="relative">
      {isDraftAndReadOnly ? (
        <div className="block">{CardContent}</div>
      ) : (
        <Link href={linkHref} key={survey.id} className="block">
          {CardContent}
        </Link>
      )}

      {survey.responseCount > 0 && (
        <EditPublicSurveyAlertDialog
          open={isCautionDialogOpen}
          setOpen={setIsCautionDialogOpen}
          isLoading={false}
          primaryButtonAction={async () => {
            setIsCautionDialogOpen(false);
          }}
          primaryButtonText={t("common.duplicate")}
          secondaryButtonAction={() =>
            window.location.assign(`/environments/${environmentId}/surveys/${survey.id}/edit`)
          }
          secondaryButtonText={t("common.edit")}
        />
      )}
    </div>
  );
};
