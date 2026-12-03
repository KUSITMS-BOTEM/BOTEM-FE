import { render, screen } from "@testing-library/react";

import type { FriendFundingResponse, FriendProfileResponse } from "@/types/friend/friend";
import FriendProfileSummary from "@/widgets/friend/FriendProfileSummary";

const funding: FriendFundingResponse = {
  fundingId: 1,
  shareKey: "share-key-1",
  type: "BIRTHDAY",
  productName: "상품 1",
  productImageUrl: null,
  deadline: "2026-10-13T23:59:59.999999",
  remainingDays: 7,
  participantCount: 2,
  firstParticipantName: "민지",
  confirmedPercentage: 50,
};

const makeProfile = (overrides: Partial<FriendProfileResponse> = {}): FriendProfileResponse => ({
  userId: 7,
  name: "지수",
  profileImageUrl: null,
  birthday: "10-13",
  birthdayDday: 0,
  fundings: [],
  wishesVisible: true,
  wishCount: 0,
  wishes: [],
  ...overrides,
});

describe("FriendProfileSummary", () => {
  it("이름과 생일, 생일까지 남은 날 안내를 보여준다", () => {
    render(<FriendProfileSummary profile={makeProfile()} />);

    expect(screen.getByText("지수")).toBeInTheDocument();
    expect(screen.getByText("생일 10월 13일")).toBeInTheDocument();
    expect(screen.getByText("오늘이 생일이에요")).toBeInTheDocument();
  });

  it("생일 정보가 없으면 생일과 남은 날 안내를 보여주지 않는다", () => {
    render(<FriendProfileSummary profile={makeProfile({ birthday: null, birthdayDday: null })} />);

    expect(screen.getByText("지수")).toBeInTheDocument();
    expect(screen.queryByText(/생일/)).not.toBeInTheDocument();
  });

  it("진행 중인 펀딩이 없으면 펀딩 섹션을 보여주지 않는다", () => {
    render(<FriendProfileSummary profile={makeProfile()} fundingNotice={<p>안내 문구</p>} />);

    expect(screen.queryByRole("heading", { name: /진행중인 펀딩/ })).not.toBeInTheDocument();
    expect(screen.queryByText("안내 문구")).not.toBeInTheDocument();
  });

  it("진행 중인 펀딩이 있으면 펀딩 섹션과 fundingNotice를 함께 보여준다", () => {
    render(
      <FriendProfileSummary
        profile={makeProfile({ fundings: [funding] })}
        fundingNotice={<p>안내 문구</p>}
      />,
    );

    expect(screen.getByRole("heading", { name: "진행중인 펀딩 1개" })).toBeInTheDocument();
    expect(screen.getByText("안내 문구")).toBeInTheDocument();
  });
});
