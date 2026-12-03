import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { useWithdrawMutation } from "@/hooks/mutations/user/useWithdrawMutation";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";
import type { MyProfile } from "@/types/user/profile";
import MyProfileContainer from "@/widgets/user/MyProfileContainer";

const push = vi.fn();
const back = vi.fn();
const withdraw = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ back, push }) }));
vi.mock("@/hooks/mutations/user/useWithdrawMutation");
vi.mock("@/hooks/queries/user/useMyProfileQuery");
const updateProfile = vi.fn();
const uploadProfileImage = vi.fn();
vi.mock("@/hooks/mutations/user/useUpdateMyProfileMutation", () => ({
  useUpdateMyProfileMutation: () => ({ mutate: updateProfile, isPending: false }),
}));
vi.mock("@/hooks/mutations/user/useUploadProfileImageMutation", () => ({
  useUploadProfileImageMutation: () => ({ mutate: uploadProfileImage }),
}));
vi.mock("@/widgets/user/ConnectedAccountBottomSheet", () => ({
  default: ({ open, email }: { open: boolean; email: string | null }) =>
    open ? <div>연결된 계정 시트 {email}</div> : null,
}));

const PROFILE: MyProfile = {
  nickname: "지유",
  name: null,
  profileImageUrl: null,
  birthday: "10-13",
  wishProfileUrl: "https://botem.site/@jiyu",
  kakaoConnected: true,
  email: "jiyu@kakao.com",
  joinedAt: "2025-01-01",
};

const mockProfile = (profile: MyProfile) =>
  vi
    .mocked(useMyProfileQuery)
    .mockReturnValue({ data: profile } as unknown as ReturnType<typeof useMyProfileQuery>);

beforeAll(async () => {
  // 지연 로딩 시트의 첫 import 변환이 병렬 부하에서 findBy 대기(기본 1초)를 넘기므로 미리 모듈 캐시에 올린다. MyProfileContainer에 지연 로딩 시트를 추가하면 여기에도 같이 넣을 것
  await Promise.all([
    import("@/widgets/user/NameEditContainer"),
    import("@/widgets/user/BirthdayEditContainer"),
  ]);
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useWithdrawMutation).mockReturnValue({ mutate: withdraw } as unknown as ReturnType<
    typeof useWithdrawMutation
  >);
  mockProfile(PROFILE);
});
afterEach(() => vi.unstubAllGlobals());

describe("MyProfileContainer", () => {
  it("위시 프로필 링크를 프로토콜 없이 보여주고, 링크 복사 시 전체 URL을 클립보드에 쓴다", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(<MyProfileContainer />);

    expect(screen.getByText("botem.site/@jiyu")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "링크 복사" }));

    expect(writeText).toHaveBeenCalledWith("https://botem.site/@jiyu");
  });

  it("위시 프로필 링크가 없으면 링크 복사 버튼이 비활성이다", () => {
    mockProfile({ ...PROFILE, wishProfileUrl: "" });
    render(<MyProfileContainer />);

    expect(screen.getByRole("button", { name: "링크 복사" })).toBeDisabled();
  });

  it("열기 전에는 수정·연결된 계정 시트를 마운트하지 않는다", () => {
    render(<MyProfileContainer />);

    expect(
      screen.queryByRole("dialog", { name: "이름 수정", hidden: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "생일 수정", hidden: true }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/연결된 계정 시트/)).not.toBeInTheDocument();
  });

  it("이름·생일 행 전체를 누르면 각 수정 시트를 연다", async () => {
    render(<MyProfileContainer />);

    await userEvent.click(screen.getByRole("button", { name: /이름.*지유/ }));
    expect(await screen.findByRole("dialog", { name: "이름 수정" })).toBeInTheDocument();
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "이름 수정" })).getByRole("button", {
        name: "뒤로 가기",
      }),
    );

    await userEvent.click(screen.getByRole("button", { name: /생일.*10월 13일/ }));
    expect(await screen.findByRole("dialog", { name: "생일 수정" })).toBeInTheDocument();
  });

  it("연결된 계정을 누르면 연결된 계정 시트가 열린다", async () => {
    render(<MyProfileContainer />);

    await userEvent.click(screen.getByRole("button", { name: "연결된 계정" }));

    expect(await screen.findByText("연결된 계정 시트 jiyu@kakao.com")).toBeInTheDocument();
  });

  it("뒤로 가기를 누르면 닫히는 슬라이드가 끝난 뒤 이전 페이지로 돌아간다", async () => {
    render(<MyProfileContainer />);

    await userEvent.click(screen.getByRole("button", { name: "뒤로 가기" }));

    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
  });

  describe("프로필 이미지 미리보기", () => {
    const uploadPhoto = async (container: HTMLElement) => {
      const input = container.querySelector('input[type="file"]') as HTMLInputElement;
      await userEvent.upload(input, new File(["dummy"], "photo.png", { type: "image/png" }));
    };

    beforeAll(() => {
      URL.createObjectURL = vi.fn(() => "blob:mock-url");
      URL.revokeObjectURL = vi.fn();
      global.createImageBitmap = vi.fn(() =>
        Promise.resolve({ close: vi.fn() }),
      ) as unknown as typeof createImageBitmap;
    });

    it("이미지 업로드가 실패하면 미리보기를 내리고 이전 이미지로 되돌린다", async () => {
      let failUpload: () => void = () => {};
      uploadProfileImage.mockImplementation((_file: File, options: { onError: () => void }) => {
        failUpload = options.onError;
      });
      const { container } = render(<MyProfileContainer />);

      await uploadPhoto(container);
      expect(await screen.findByAltText("프로필 이미지")).toHaveAttribute("src", "blob:mock-url");

      act(() => failUpload());

      expect(screen.queryByAltText("프로필 이미지")).not.toBeInTheDocument();
    });

    it("프로필 저장이 실패하면 미리보기를 내리고 이전 이미지로 되돌린다", async () => {
      uploadProfileImage.mockImplementation(
        (_file: File, options: { onSuccess: (imageUrl: string) => void }) =>
          options.onSuccess("https://example.com/uploaded.png"),
      );
      let failSave: () => void = () => {};
      updateProfile.mockImplementation((_body: unknown, options: { onError: () => void }) => {
        failSave = options.onError;
      });
      const { container } = render(<MyProfileContainer />);

      await uploadPhoto(container);
      expect(await screen.findByAltText("프로필 이미지")).toHaveAttribute("src", "blob:mock-url");

      act(() => failSave());

      expect(screen.queryByAltText("프로필 이미지")).not.toBeInTheDocument();
    });
  });

  it("프로필을 불러오는 중이면 로딩 상태를 보여준다", () => {
    vi.mocked(useMyProfileQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as unknown as ReturnType<typeof useMyProfileQuery>);
    render(<MyProfileContainer />);

    expect(screen.getByRole("status")).toHaveTextContent("내 프로필을 불러오는 중이에요");
    expect(screen.queryByText("이름")).not.toBeInTheDocument();
  });

  it("프로필을 불러오지 못하면 안내와 다시 시도 버튼을 보여주고, 누르면 다시 조회한다", async () => {
    const refetch = vi.fn();
    vi.mocked(useMyProfileQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      refetch,
    } as unknown as ReturnType<typeof useMyProfileQuery>);
    render(<MyProfileContainer />);

    expect(screen.getByText("프로필을 불러오지 못했어요")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "뒤로 가기" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));

    expect(refetch).toHaveBeenCalled();
  });

  it("프로필을 불러오지 못해도 회원 탈퇴를 요청할 수 있다", async () => {
    vi.mocked(useMyProfileQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyProfileQuery>);
    render(<MyProfileContainer />);

    await userEvent.click(screen.getByRole("button", { name: "회원 탈퇴" }));

    expect(withdraw).toHaveBeenCalled();
  });

  // 성공 뒤 랜딩 새로고침은 useWithdrawMutation 테스트에서 검증한다
  it("회원 탈퇴를 누르면 탈퇴를 요청한다", async () => {
    render(<MyProfileContainer />);

    await userEvent.click(screen.getByRole("button", { name: "회원 탈퇴" }));

    expect(withdraw).toHaveBeenCalled();
  });
});
