import { useCollections } from "@/api/features/collection";
import { useCustomizations } from "@/api/features/home";
import Container from "@/components/shared/Container";
import Image from "next/image";
import Link from "next/link";
const Memory = () => {
  const {
    data: collection,
    // isLoading: collectionLoading,
    // isError: collectionError,
  } = useCollections();
  const collectionLength = collection?.filter(
    (item) => item.status === "published"
  );
  const {
      data: customizations,
      isLoading: customizationsLoading,
    } = useCustomizations();
  
    const about = customizations?.find((item) => item.slug === "about-page");
  

  return (
<div className="">
    <Container className="">
          {/* <div className="flex lg:hidden items-center md:gap-4 mt-20" aria-hidden="true">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[black] md:to-[black]" />
            <span className="hidden lg:flex h-2.5 w-2.5 rotate-45 border border-[black]" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[black] md:to-[black]" />
          </div> */}
      <hr className="w-full border-t-black border-[.5px] mt-20"/>

        </Container>
    <Container className="lg:grid grid-cols-2   flex lg:mt-0 flex-col-reverse  items-center pb-10 md:pb-20 lg:pb-50 pt-8 md:pt-29.75 gap-15">
      <div className="  ">
        <p className="font-medium pt-12 lg:pt-0 text-[11px] md:text-xl text-[#404944]">
          Est. Port Harcourt 2022
        </p>
        <div className=" md:mt-8">
          <p className="text-[32px] md:text-[64px] text-[#000000] leading-12.5">
            {" "}
            Fashion as{" "}
          </p>
          <span className="text-[#7B3C10] text-4xl md:text-5xl md:leading-[70px]">
            Living memory
          </span>
          <p className="text-base md:text-[24px] text-[#000000]">
            We design for the woman who arrives in her own time, confidently,
            and entirely herself. Pieces created to transcend seasons and
            trends.
          </p>
          <div className="mt-4 lg:block flex justify-end w-full lg:mt-8">
            <Link className="text-sm text-[#000000] underline hidden lg:block " href="/about">
              OUR STORY
            </Link>
            <Link  href={"/about"}  className={`group w-fit relative lg:hidden inline-flex items-center justify-center overflow-hidden rounded-[50px] border px-3 md:px-6 py-2 md:py-4 font-[var(--font-inter)] text-xs font-medium tracking-wide border-black`}>OUR STORY</Link>

          </div>
        </div>
      </div>
       <div className="h-150 relative w-full">
        {/* <img
          src="/memory.png"
          className="h-full rounded-lg w-full object-cover"
        /> */}

          <Image
                  src={about?.options?.[0]?.imageUrl || "/soibi-about.jpg"}
                  alt="about"
                  fill
                  className="object-cover mt-10 lg:mt-0 rounded-lg object-top"
                />
        <div className="absolute -bottom-24 lg:-bottom-7 lg:-left-10 left-2 w-48.25 rounded-[10px] bg-black p-6 animate-subtle-bounce">
          <p className="flex items-baseline text-[50px] leading-none text-white">
            {collectionLength?.length}
            <span className="ml-1 text-[20px]">Collections</span>
          </p>

          <p className="mt-3 text-sm text-white">
            Beauty of a lady in her ankara
          </p>
        </div>
      </div>
    </Container>
    </div>
  );
};

export default Memory;
