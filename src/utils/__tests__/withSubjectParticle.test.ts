import {
  withDirectionalParticle,
  withObjectParticle,
  withSubjectParticle,
  withVocativeParticle,
} from "@/utils/withSubjectParticle";

describe("withVocativeParticle", () => {
  it.each(["민준", "서진"])("받침이 있는 이름 %s 뒤에는 '아'를 붙인다", name => {
    expect(withVocativeParticle(name)).toBe(`${name}아`);
  });

  it.each(["지유", "Tom"])("받침이 없거나 영문인 이름 %s 뒤에는 '야'를 붙인다", name => {
    expect(withVocativeParticle(name)).toBe(`${name}야`);
  });
});

describe("withSubjectParticle", () => {
  it.each(["민준", "서진", "혁"])("받침이 있는 이름 %s 뒤에는 '이'를 붙인다", name => {
    expect(withSubjectParticle(name)).toBe(`${name}이`);
  });

  it.each(["지유", "서하", "수"])("받침이 없는 이름 %s 뒤에는 '가'를 붙인다", name => {
    expect(withSubjectParticle(name)).toBe(`${name}가`);
  });

  it("영문으로 끝나는 이름 뒤에는 '가'를 붙인다", () => {
    expect(withSubjectParticle("Tom")).toBe("Tom가");
  });

  it("한글 범위의 처음('가', 받침 없음)과 끝('힣', 받침 있음)을 구분한다", () => {
    expect(withSubjectParticle("가")).toBe("가가");
    expect(withSubjectParticle("힣")).toBe("힣이");
  });

  it("한글 범위 밖 자모로 끝나면 '가'를 붙인다", () => {
    expect(withSubjectParticle("ㄱ")).toBe("ㄱ가");
  });
});

describe("withObjectParticle", () => {
  it.each(["민준", "서진", "혁"])("받침이 있는 단어 %s 뒤에는 '을'을 붙인다", name => {
    expect(withObjectParticle(name)).toBe(`${name}을`);
  });

  it.each(["지유", "서하", "Tom"])(
    "받침이 없거나 영문으로 끝나는 단어 %s 뒤에는 '를'을 붙인다",
    name => {
      expect(withObjectParticle(name)).toBe(`${name}를`);
    },
  );
});

describe("withDirectionalParticle", () => {
  it.each(["에어팟", "책상"])("ㄹ이 아닌 받침이 있는 단어 %s 뒤에는 '으로'를 붙인다", name => {
    expect(withDirectionalParticle(name)).toBe(`${name}으로`);
  });

  it.each(["연필", "운동화", "iPad"])(
    "받침이 없거나 ㄹ 받침·영문으로 끝나는 단어 %s 뒤에는 '로'를 붙인다",
    name => {
      expect(withDirectionalParticle(name)).toBe(`${name}로`);
    },
  );
});

describe("숫자로 끝나는 이름", () => {
  it.each([
    ["에어팟 프로 3", "을"],
    ["Jin7", "을"],
    ["아이폰 16", "을"],
    ["갤럭시 S10", "을"],
    ["WH-1000", "을"],
    ["버전 0", "을"],
    ["스위치 2", "를"],
    ["PS5", "를"],
    ["XM9", "를"],
  ])("숫자를 읽는 소리의 받침으로 %s 뒤에 '%s'를 붙인다", (name, particle) => {
    expect(withObjectParticle(name)).toBe(`${name}${particle}`);
  });

  it("주격 조사도 같은 기준을 따른다", () => {
    expect(withSubjectParticle("에어팟 프로 3")).toBe("에어팟 프로 3이");
    expect(withSubjectParticle("스위치 2")).toBe("스위치 2가");
  });

  it.each([
    ["아이폰 17", "로"],
    ["갤럭시 S8", "로"],
    ["에어팟 프로 3", "으로"],
    ["갤럭시 S10", "으로"],
    ["PS5", "로"],
  ])("ㄹ 받침(일·칠·팔)은 '로', 그 밖의 받침은 '으로'를 붙인다: %s → '%s'", (name, particle) => {
    expect(withDirectionalParticle(name)).toBe(`${name}${particle}`);
  });
});
