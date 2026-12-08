import React from "react";
import { useNavigate } from "react-router-dom";
import { getFullImageUrl } from "../../../utils/helper";

const BlogPostSummaryCard = ({
  title,
  coverImageUrl,
  description,
  tags = [],
  updatedOn,
  authorName,
  authProfileImg,
  onClick,
  showImage = true,
  showAuthorInfo = true,
}) => {
  const navigate = useNavigate();
  const isClickable = typeof onClick === "function";

  return  <div
      className={`surface-card overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 ${isClickable ? "cursor-pointer" : "cursor-default"}`}
      onClick={isClickable ? onClick : undefined}
    >
      {showImage && (
        <img
          src={getFullImageUrl(coverImageUrl)}
          alt={title}
          className="w-full h-64 object-cover"
        />
      )}

      <div className="p-4 md:p-6">
        <h2 className="text-base md:text-lg font-bold mb-2 line-clamp-3">
          {title}
        </h2>

        <p className="text-gray-700 text-xs mb-4 line-clamp-3">{description}</p>

        <div className="flex items-center flex-wrap gap-2 mb-4">
          {tags.slice(0, 3).map((tag, index) => (
            <button
              key={index}
              className="bg-sky-200/50 text-sky-800/80 text-xs font-medium px-3 py-0.5 rounded-full text-nowrap cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/tag/${tag}`);
              }}
            >
              # {tag}
            </button>
          ))}
        </div>

        {showAuthorInfo ? (
          <div className="flex items-center">
            <img
              src={getFullImageUrl(authProfileImg)}
              alt={authorName}
              className="w-8 h-8 rounded-full mr-2"
            />

            <div>
              <p className="text-gray-600 text-sm">{authorName}</p>
              <p className="text-gray-500 text-xs">{updatedOn}</p>
            </div>
          </div>
        ) : (
          <p className="text-gray-500 text-xs">{updatedOn}</p>
        )}
      </div>
    </div>
};

export default BlogPostSummaryCard;
