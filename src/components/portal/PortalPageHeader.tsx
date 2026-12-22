import pattern from "@/assets/ssm-structure-pattern.png";
import { portalContainer } from "./PortalShell";

type Props = {
  /** Short label above the title, shown in capitals. */
  overline: string;
  /** White part of the title. */
  title: string;
  /** Accent word after the title, shown in olive beige. */
  accent?: string;
  /** One line below the title. */
  subtitle?: React.ReactNode;
  /** Controls on the right of the hero, such as a search field or buttons. */
  children?: React.ReactNode;
};

/** Dark green hero strip below the portal top bar, the page head of every portal sub-page. */
const PortalPageHeader = ({ overline, title, accent, subtitle, children }: Props) => (
  <section className="relative overflow-hidden bg-portal-green text-white">
    <img src={pattern} alt="" aria-hidden className="pointer-events-none absolute -right-24 -top-32 w-[560px] max-w-none opacity-[0.16]" />
    <div className={`${portalContainer} relative flex flex-col gap-5 pb-9 pt-8 md:flex-row md:items-end md:justify-between md:gap-10 md:pb-10 md:pt-9`}>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">{overline}</p>
        <h1 className="mt-2 break-words text-3xl font-semibold leading-tight md:text-[40px]">
          {title}{accent && <> <span className="text-portal-olive">{accent}</span></>}
        </h1>
        {subtitle && <p className="mt-2 max-w-2xl text-[15px] text-white/85">{subtitle}</p>}
      </div>
      {children && <div className="w-full shrink-0 md:w-auto">{children}</div>}
    </div>
  </section>
);
export default PortalPageHeader;
