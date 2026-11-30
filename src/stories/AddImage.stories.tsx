import { useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import AddImage from "@/widgets/funding/AddImage";
import SampleProduct from "@/assets/images/samples/sample-product.png";

function ControlledAddImage({ value, onChange, ...props }: ComponentProps<typeof AddImage>) {
  const [file, setFile] = useState(value);

  return (
    <AddImage
      {...props}
      value={file}
      onChange={next => {
        setFile(next);
        onChange(next);
      }}
    />
  );
}

const meta = {
  title: "Widgets/Funding/AddImage",
  component: AddImage,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "이미지 파일 하나를 골라 미리보기를 보여주는 입력 영역입니다. `allowedTypes`·`maxSizeBytes`를 벗어나거나 이미지로 열 수 없는 파일은 `onChange`로 넘기지 않고 토스트로 이유를 알립니다.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    value: { control: false },
    onChange: { control: false },
    label: { control: "text" },
    allowedTypes: { control: "object" },
    maxSizeBytes: { control: "number" },
    className: { control: "text" },
  },
  args: {
    value: null,
    onChange: fn(),
  },
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  render: args => <ControlledAddImage {...args} />,
} satisfies Meta<typeof AddImage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithPreview: Story = {
  loaders: [
    async () => {
      const blob = await (await fetch(SampleProduct.src)).blob();
      return { file: new File([blob], "sample-product.png", { type: blob.type }) };
    },
  ],
  render: (args, { loaded }) => <ControlledAddImage {...args} value={loaded.file} />,
};

export const RestrictedProofPhoto: Story = {
  args: {
    label: "인증 사진",
    allowedTypes: ["image/jpeg", "image/png", "image/webp"],
    maxSizeBytes: 5 * 1024 * 1024,
  },
};
