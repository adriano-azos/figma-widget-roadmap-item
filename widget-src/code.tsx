const { widget } = figma
const {
  AutoLayout,
  Text,
  Input,
  Ellipse,
  Image,
  SVG,
  useSyncedState,
  usePropertyMenu,
  useEffect,
  register,
} = widget

type ActiveUserSnapshot = {
  id: string | null
  name: string
  photoUrl: string | null
  color: string
  sessionId: number
}

const POST_IT_PINK = "#FDDCE2"
const BACKGROUND_COLOR_OPTIONS = [
  { option: "#FDDCE2", tooltip: "Pink" },
  { option: "#FFF9C4", tooltip: "Yellow" },
  { option: "#B3E5FC", tooltip: "Light blue" },
  { option: "#C8E6C9", tooltip: "Light green" },
  { option: "#E1BEE7", tooltip: "Lavender" },
  { option: "#FFCCBC", tooltip: "Peach" },
] as const
const TEXT_DARK = "#2d2d2d"
const BORDER_GRAY = "#6B6B6B"
const WHITE = "#ffffff"
const AVATAR_SIZE = 24
const PROGRESS_STEP = 10
const MIN_PROGRESS = 0
const MAX_PROGRESS = 100
const PROGRESS_TRACK_HEIGHT = 8
/** Content width for fill % when container is max (220 - 24 padding) */
const PROGRESS_TRACK_FILL_BASE = 196
const PROGRESS_TRACK_BG = "#E8E8E8"
const PROGRESS_FILL = "#81C784"

const SVG_LEFT_ARROW = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 12L6 8L10 4" stroke="${BORDER_GRAY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const SVG_RIGHT_ARROW = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 4L10 8L6 12" stroke="${BORDER_GRAY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`

function formatUserNames(names: string[]): string {
  if (names.length === 0) return "Assign users"
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return names.slice(0, -1).join(", ") + " and " + names[names.length - 1]
}

function RoadmapPostIt() {
  const [selectedSessionIds, setSelectedSessionIds] = useSyncedState<string[]>("selectedUsers", [])
  const [storyText, setStoryText] = useSyncedState<string | null>("storyText", null)
  const [progress, setProgress] = useSyncedState("progress", 0)
  const [backgroundColor, setBackgroundColor] = useSyncedState("backgroundColor", POST_IT_PINK)
  const [activeUsersSnapshot, setActiveUsersSnapshot] = useSyncedState<ActiveUserSnapshot[]>("activeUsersSnapshot", [])

  useEffect(() => {
    const users = figma.activeUsers ?? []
    const newSnapshot: ActiveUserSnapshot[] = users.map((u) => ({
      id: u.id,
      name: u.name,
      photoUrl: u.photoUrl,
      color: u.color,
      sessionId: u.sessionId,
    }))
    const changed =
      newSnapshot.length !== activeUsersSnapshot.length ||
      newSnapshot.some((u, i) => activeUsersSnapshot[i]?.sessionId !== u.sessionId)
    if (changed) {
      setActiveUsersSnapshot(newSnapshot)
    }
  })

  const activeUsers = activeUsersSnapshot

  const selectedUsers = selectedSessionIds
    .map((id) => activeUsers.find((u) => String(u.sessionId) === id))
    .filter((u): u is ActiveUserSnapshot => Boolean(u))

  const assignUserOptions = [
    { option: "", label: "Select user to assign..." },
    ...activeUsers.map((u) => ({ option: String(u.sessionId), label: u.name })),
  ]

  const menuItems: Array<WidgetPropertyMenuItem> = [
    {
      itemType: "color-selector",
      propertyName: "backgroundColor",
      tooltip: "Background color",
      selectedOption: backgroundColor,
      options: [...BACKGROUND_COLOR_OPTIONS],
    },
    { itemType: "separator" },
    {
      itemType: "dropdown",
      propertyName: "assignUser",
      tooltip: "Assign user (logged in / in this file)",
      selectedOption: "",
      options: assignUserOptions,
    },
  ]
  selectedUsers.forEach((user) => {
    menuItems.push({
      itemType: "action",
      propertyName: `remove-${user.sessionId}`,
      tooltip: `Remove ${user.name}`,
    })
  })
  if (activeUsers.length === 0 && selectedUsers.length === 0) {
    menuItems.push({ itemType: "separator" })
    menuItems.push({
      itemType: "action",
      propertyName: "no-users",
      tooltip: "No users in file — open with others to assign",
    })
  }

  usePropertyMenu(menuItems, ({ propertyName, propertyValue }) => {
    if (propertyName === "backgroundColor" && propertyValue) {
      setBackgroundColor(propertyValue)
      return
    }
    if (propertyName === "assignUser" && propertyValue) {
      const sessionId = String(propertyValue)
      if (sessionId && !selectedSessionIds.includes(sessionId)) {
        setSelectedSessionIds([...selectedSessionIds, sessionId])
      }
      return
    }
    if (propertyName === "no-users") return
    if (propertyName.startsWith("remove-")) {
      const sessionId = propertyName.slice(7)
      setSelectedSessionIds(selectedSessionIds.filter((id) => id !== sessionId))
    }
  })

  const names = selectedUsers.map((u) => u.name)
  const displayNames = formatUserNames(names)

  const decrementProgress = () => {
    setProgress(Math.max(MIN_PROGRESS, progress - PROGRESS_STEP))
  }
  const incrementProgress = () => {
    setProgress(Math.min(MAX_PROGRESS, progress + PROGRESS_STEP))
  }

  return (
    <AutoLayout
      direction="vertical"
      padding={12}
      spacing={10}
      fill={backgroundColor}
      cornerRadius={8}
      stroke={BORDER_GRAY}
      strokeWidth={1}
      minWidth={340}
      minHeight={160}
      verticalAlignItems="start"
    >
      {/* Top: user avatars + names */}
      <AutoLayout
        direction="horizontal"
        spacing={6}
        verticalAlignItems="center"
        width="fill-parent"
      >
        <AutoLayout direction="horizontal" spacing={-6} verticalAlignItems="center">
          {selectedUsers.slice(0, 3).map((user) =>
            user.photoUrl ? (
              <Image
                key={user.sessionId}
                src={user.photoUrl}
                width={AVATAR_SIZE}
                height={AVATAR_SIZE}
                cornerRadius={AVATAR_SIZE / 2}
              />
            ) : (
              <Ellipse
                key={user.sessionId}
                width={AVATAR_SIZE}
                height={AVATAR_SIZE}
                fill={user.color || WHITE}
                stroke={BORDER_GRAY}
                strokeWidth={1}
              />
            )
          )}
          {selectedUsers.length === 0 && (
            <Ellipse
              width={AVATAR_SIZE}
              height={AVATAR_SIZE}
              fill={WHITE}
              stroke={BORDER_GRAY}
              strokeWidth={1}
            />
          )}
        </AutoLayout>
        <Text
          fontSize={12}
          fill={TEXT_DARK}
          width="fill-parent"
        >
          {displayNames}
        </Text>
      </AutoLayout>

      {/* Middle: editable text — flexible container fills remaining height */}
      <AutoLayout
        direction="vertical"
        width="fill-parent"
        height="fill-parent"
      >
        <Input
          value={storyText}
          placeholder="Text"
          onTextEditEnd={(e) => setStoryText(e.characters || null)}
          width="fill-parent"
          height="fill-parent"
          fontSize={14}
          fill={TEXT_DARK}
          inputBehavior="multiline"
        />
      </AutoLayout>

      {/* Bottom: progress — row (arrows + %) then track that fills parent width */}
      <AutoLayout
        direction="vertical"
        spacing={8}
        width="fill-parent"
        minWidth={120}
        maxWidth={220}
        padding={{ left: 12, right: 12, top: 8, bottom: 8 }}
        fill={WHITE}
        cornerRadius={6}
        stroke={BORDER_GRAY}
        strokeWidth={1}
      >
        {/* Row: arrows + percentage */}
        <AutoLayout
          direction="horizontal"
          spacing={8}
          verticalAlignItems="center"
          horizontalAlignItems="center"
          width="fill-parent"
        >
          {progress > MIN_PROGRESS ? (
            <AutoLayout onClick={decrementProgress} padding={4}>
              <SVG src={SVG_LEFT_ARROW} />
            </AutoLayout>
          ) : (
            <AutoLayout width={24} height={24} />
          )}
          <AutoLayout width="fill-parent" horizontalAlignItems="center" verticalAlignItems="center">
            <Text fontSize={14} fill={TEXT_DARK}>
              {progress}%
            </Text>
          </AutoLayout>
          {progress < MAX_PROGRESS ? (
            <AutoLayout onClick={incrementProgress} padding={4}>
              <SVG src={SVG_RIGHT_ARROW} />
            </AutoLayout>
          ) : (
            <AutoLayout width={24} height={24} />
          )}
        </AutoLayout>
        {/* Progress track: fills parent width; fill segment = progress %, rest = spacer */}
        <AutoLayout
          direction="horizontal"
          width="fill-parent"
          height={PROGRESS_TRACK_HEIGHT}
          fill={PROGRESS_TRACK_BG}
          cornerRadius={PROGRESS_TRACK_HEIGHT / 2}
          overflow="hidden"
        >
          <AutoLayout
            width={Math.min(
              PROGRESS_TRACK_FILL_BASE,
              Math.max(0, Math.round((PROGRESS_TRACK_FILL_BASE * progress) / 100))
            )}
            height="fill-parent"
            fill={PROGRESS_FILL}
            cornerRadius={PROGRESS_TRACK_HEIGHT / 2}
          />
          <AutoLayout width="fill-parent" height="fill-parent" />
        </AutoLayout>
      </AutoLayout>
    </AutoLayout>
  )
}

widget.register(RoadmapPostIt)
