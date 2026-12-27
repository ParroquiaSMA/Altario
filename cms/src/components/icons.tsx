/**
 * Íconos del panel: Hugeicons, la misma librería que el menú de Sensilo.
 * Se importan de a uno porque el índice de la librería pesa varios MB.
 */
import * as React from "react"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import Album02Svg from "@hugeicons/core-free-icons/Album02Icon"
import AlertCircleSvg from "@hugeicons/core-free-icons/AlertCircleIcon"
import Archive02Svg from "@hugeicons/core-free-icons/Archive02Icon"
import ArchiveArrowUpSvg from "@hugeicons/core-free-icons/ArchiveArrowUpIcon"
import ArrowDown01Svg from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowLeft01Svg from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowLeft02Svg from "@hugeicons/core-free-icons/ArrowLeft02Icon"
import ArrowLeftDoubleSvg from "@hugeicons/core-free-icons/ArrowLeftDoubleIcon"
import ArrowReloadHorizontalSvg from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon"
import ArrowRight01Svg from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ArrowRightDoubleSvg from "@hugeicons/core-free-icons/ArrowRightDoubleIcon"
import ArrowUp02Svg from "@hugeicons/core-free-icons/ArrowUp02Icon"
import BookOpen01Svg from "@hugeicons/core-free-icons/BookOpen01Icon"
import BrowserSvg from "@hugeicons/core-free-icons/BrowserIcon"
import Calendar03Svg from "@hugeicons/core-free-icons/Calendar03Icon"
import Call02Svg from "@hugeicons/core-free-icons/Call02Icon"
import Cancel01Svg from "@hugeicons/core-free-icons/Cancel01Icon"
import CharitySvg from "@hugeicons/core-free-icons/CharityIcon"
import CheckmarkCircle02Svg from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import ChurchSvg from "@hugeicons/core-free-icons/ChurchIcon"
import Clock01Svg from "@hugeicons/core-free-icons/Clock01Icon"
import CloudUploadSvg from "@hugeicons/core-free-icons/CloudUploadIcon"
import Copy01Svg from "@hugeicons/core-free-icons/Copy01Icon"
import CreditCardSvg from "@hugeicons/core-free-icons/CreditCardIcon"
import DashboardSquare01Svg from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import Delete02Svg from "@hugeicons/core-free-icons/Delete02Icon"
import Download01Svg from "@hugeicons/core-free-icons/Download01Icon"
import File01Svg from "@hugeicons/core-free-icons/File01Icon"
import FilterHorizontalSvg from "@hugeicons/core-free-icons/FilterHorizontalIcon"
import FloppyDiskSvg from "@hugeicons/core-free-icons/FloppyDiskIcon"
import Globe02Svg from "@hugeicons/core-free-icons/Globe02Icon"
import Image01Svg from "@hugeicons/core-free-icons/Image01Icon"
import InformationCircleSvg from "@hugeicons/core-free-icons/InformationCircleIcon"
import Key01Svg from "@hugeicons/core-free-icons/Key01Icon"
import LaptopSvg from "@hugeicons/core-free-icons/LaptopIcon"
import LeftToRightListBulletSvg from "@hugeicons/core-free-icons/LeftToRightListBulletIcon"
import LeftToRightListNumberSvg from "@hugeicons/core-free-icons/LeftToRightListNumberIcon"
import Link01Svg from "@hugeicons/core-free-icons/Link01Icon"
import LinkSquare02Svg from "@hugeicons/core-free-icons/LinkSquare02Icon"
import Loading03Svg from "@hugeicons/core-free-icons/Loading03Icon"
import Location01Svg from "@hugeicons/core-free-icons/Location01Icon"
import Logout01Svg from "@hugeicons/core-free-icons/Logout01Icon"
import Mail01Svg from "@hugeicons/core-free-icons/Mail01Icon"
import MailReply01Svg from "@hugeicons/core-free-icons/MailReply01Icon"
import Megaphone01Svg from "@hugeicons/core-free-icons/Megaphone01Icon"
import Menu01Svg from "@hugeicons/core-free-icons/Menu01Icon"
import MinusSignSvg from "@hugeicons/core-free-icons/MinusSignIcon"
import Moon02Svg from "@hugeicons/core-free-icons/Moon02Icon"
import MoreVerticalSvg from "@hugeicons/core-free-icons/MoreVerticalIcon"
import News01Svg from "@hugeicons/core-free-icons/News01Icon"
import Notification01Svg from "@hugeicons/core-free-icons/Notification01Icon"
import PaintBoardSvg from "@hugeicons/core-free-icons/PaintBoardIcon"
import PencilEdit02Svg from "@hugeicons/core-free-icons/PencilEdit02Icon"
import PlusSignSvg from "@hugeicons/core-free-icons/PlusSignIcon"
import QuoteUpSvg from "@hugeicons/core-free-icons/QuoteUpIcon"
import RefreshSvg from "@hugeicons/core-free-icons/RefreshIcon"
import RepeatSvg from "@hugeicons/core-free-icons/RepeatIcon"
import Search01Svg from "@hugeicons/core-free-icons/Search01Icon"
import SentSvg from "@hugeicons/core-free-icons/SentIcon"
import Settings01Svg from "@hugeicons/core-free-icons/Settings01Icon"
import Share08Svg from "@hugeicons/core-free-icons/Share08Icon"
import SidebarLeftSvg from "@hugeicons/core-free-icons/SidebarLeftIcon"
import SourceCodeSvg from "@hugeicons/core-free-icons/SourceCodeIcon"
import SparklesSvg from "@hugeicons/core-free-icons/SparklesIcon"
import Sun03Svg from "@hugeicons/core-free-icons/Sun03Icon"
import TextBoldSvg from "@hugeicons/core-free-icons/TextBoldIcon"
import TextItalicSvg from "@hugeicons/core-free-icons/TextItalicIcon"
import Tick02Svg from "@hugeicons/core-free-icons/Tick02Icon"
import TickDouble02Svg from "@hugeicons/core-free-icons/TickDouble02Icon"
import UserCheck01Svg from "@hugeicons/core-free-icons/UserCheck01Icon"
import UserGroupSvg from "@hugeicons/core-free-icons/UserGroupIcon"
import UserSvg from "@hugeicons/core-free-icons/UserIcon"
import ViewSvg from "@hugeicons/core-free-icons/ViewIcon"
import ViewOffSvg from "@hugeicons/core-free-icons/ViewOffIcon"

type IconProps = Omit<React.ComponentProps<typeof HugeiconsIcon>, "icon">

const icon = (svg: IconSvgElement) =>
  function Icon({ strokeWidth = 2, ...props }: IconProps) {
    return <HugeiconsIcon icon={svg} strokeWidth={strokeWidth} aria-hidden="true" {...props} />
  }

export const AlertCircleIcon = icon(AlertCircleSvg)
export const ArchiveIcon = icon(Archive02Svg)
export const ArchiveRestoreIcon = icon(ArchiveArrowUpSvg)
export const ArrowLeftIcon = icon(ArrowLeft02Svg)
export const ArrowUpIcon = icon(ArrowUp02Svg)
export const BellRingIcon = icon(Notification01Svg)
export const BoldIcon = icon(TextBoldSvg)
export const BookOpenIcon = icon(BookOpen01Svg)
export const CalendarIcon = icon(Calendar03Svg)
export const CheckCheckIcon = icon(TickDouble02Svg)
export const CheckCircle2Icon = icon(CheckmarkCircle02Svg)
export const CheckIcon = icon(Tick02Svg)
export const ChevronDownIcon = icon(ArrowDown01Svg)
export const ChevronLeftIcon = icon(ArrowLeft01Svg)
export const ChevronRightIcon = icon(ArrowRight01Svg)
export const ChevronsLeftIcon = icon(ArrowLeftDoubleSvg)
export const ChevronsRightIcon = icon(ArrowRightDoubleSvg)
export const ChurchIcon = icon(ChurchSvg)
export const ClockIcon = icon(Clock01Svg)
export const CodeIcon = icon(SourceCodeSvg)
export const CopyIcon = icon(Copy01Svg)
export const CreditCardIcon = icon(CreditCardSvg)
export const DownloadIcon = icon(Download01Svg)
export const Edit3Icon = icon(PencilEdit02Svg)
export const EllipsisVerticalIcon = icon(MoreVerticalSvg)
export const ExternalLinkIcon = icon(LinkSquare02Svg)
export const EyeIcon = icon(ViewSvg)
export const EyeOffIcon = icon(ViewOffSvg)
export const FileTextIcon = icon(File01Svg)
export const GlobeIcon = icon(Globe02Svg)
export const HeartHandshakeIcon = icon(CharitySvg)
export const ImageIcon = icon(Image01Svg)
export const ImagesIcon = icon(Album02Svg)
export const InfoIcon = icon(InformationCircleSvg)
export const ItalicIcon = icon(TextItalicSvg)
export const KeyRoundIcon = icon(Key01Svg)
export const LaptopIcon = icon(LaptopSvg)
export const LayoutDashboardIcon = icon(DashboardSquare01Svg)
export const LayoutTemplate = icon(BrowserSvg)
export const LinkIcon = icon(Link01Svg)
export const ListIcon = icon(LeftToRightListBulletSvg)
export const ListOrderedIcon = icon(LeftToRightListNumberSvg)
export const Loader2Icon = icon(Loading03Svg)
export const LogOutIcon = icon(Logout01Svg)
export const MailIcon = icon(Mail01Svg)
export const MapPinIcon = icon(Location01Svg)
export const MegaphoneIcon = icon(Megaphone01Svg)
export const MenuIcon = icon(Menu01Svg)
export const MinusIcon = icon(MinusSignSvg)
export const MoonIcon = icon(Moon02Svg)
export const NewspaperIcon = icon(News01Svg)
export const PaletteIcon = icon(PaintBoardSvg)
export const PanelLeftIcon = icon(SidebarLeftSvg)
export const PhoneIcon = icon(Call02Svg)
export const PlusIcon = icon(PlusSignSvg)
export const QuoteIcon = icon(QuoteUpSvg)
export const RefreshCwIcon = icon(RefreshSvg)
export const RepeatIcon = icon(RepeatSvg)
export const ReplyIcon = icon(MailReply01Svg)
export const RotateCcwIcon = icon(ArrowReloadHorizontalSvg)
export const SaveIcon = icon(FloppyDiskSvg)
export const SearchIcon = icon(Search01Svg)
export const SendIcon = icon(SentSvg)
export const SettingsIcon = icon(Settings01Svg)
export const Share2Icon = icon(Share08Svg)
export const SlidersHorizontalIcon = icon(FilterHorizontalSvg)
export const SparklesIcon = icon(SparklesSvg)
export const SunIcon = icon(Sun03Svg)
export const Trash2Icon = icon(Delete02Svg)
export const UploadCloudIcon = icon(CloudUploadSvg)
export const UserCheckIcon = icon(UserCheck01Svg)
export const UserIcon = icon(UserSvg)
export const UsersIcon = icon(UserGroupSvg)
export const XIcon = icon(Cancel01Svg)
