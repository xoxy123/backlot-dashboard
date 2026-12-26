// Organic educational clips. No product offer or paid placements.
export const channels = {
  tiktok: {
    name: 'TikTok',
    type: 'TikTok',
    url: 'https://www.tiktok.com/tiktokstudio/upload',
    steps:
      'Sign in to TikTok Studio, check the profile, choose the MP4 and paste the caption. Review it before posting.',
  },
  instagram: {
    name: 'Instagram',
    type: 'Instagram Reels',
    url: 'https://www.instagram.com/',
    steps:
      'Check your Instagram profile, choose Create → Post and select the video. Keep the original framing and paste the caption.',
  },
  youtube: {
    name: 'YouTube',
    type: 'YouTube Shorts',
    url: 'https://studio.youtube.com/',
    steps:
      'Check the active channel, choose Create → Upload videos and select the MP4. Paste the title and description, then review audience and visibility.',
  },
}
export const styles = {
  motion: {
    name: '3D animations',
    handle: 'backlot3d',
    sub: '3D product shots and motion graphics',
  },
  human: {
    name: 'Human demos',
    handle: 'backlotbatting',
    sub: 'Higgsfield and filmed product demos',
  },
}
export const originals = [
  {
    id: 'flythrough',
    name: 'Inside the cage',
    pick: 'tiktok',
    reason: 'Open with the spinning ball, then reveal the extra space the legs take up.',
    title: 'Inside a 55 ft batting cage in 3D',
    captions: {
      tiktok:
        'A 12 ft net needs more than 12 ft of yard. On this 55 ft cage, the base spans 17½ ft. Would it fit where you practice?\n\n#BattingCage #BackyardBaseball',
      instagram:
        'The widest point is at your feet. This 3D example shows a 12 ft net on a frame with a 17½ ft base. Leave space for ropes, access and swings too.\n\n#BaseballParents #Softball',
      youtube:
        'The base extends beyond the net on this 55 ft frame. This 3D illustration shows where to check the width. Confirm the actual layout and clearances with the manufacturer. #Shorts',
    },
  },

  {
    id: 'width',
    name: 'Will it fit?',
    pick: 'youtube',
    reason: 'Show families where to measure when they search for cage dimensions.',
    title: 'How wide is a 12 ft batting cage at ground level?',
    captions: {
      tiktok:
        'A 12 ft net in a 12 ft yard? On this 55 ft cage, the legs spread out to 17½ ft. Measure at ground level first.\n\n#BattingCage #BackyardBaseball',
      instagram:
        'Save this before you mark out a cage. On this 55 ft model, the net is 12 ft wide but the base spans 17½ ft. Plan for about 76 ft of length with the ropes, plus extra clearance.\n\n#BaseballParents #Softball #BackyardBattingCage',
      youtube:
        'The base of this 55 ft Cimarron Backyard frame spans 17½ ft. Check the manual for your exact model, including anchors and extra clearance for setup and swings. #Shorts',
    },
  },
  {
    id: 'poles',
    name: 'Buying poles locally',
    pick: 'instagram',
    reason: 'A shopping list parents can save and take to a local supplier.',
    title: 'What to price before you buy batting cage poles locally',
    captions: {
      tiktok:
        'Would you pick up 23 poles to save on shipping? Get the cost of the steel and the trip before you decide.\n\n#BaseballDIY #BattingCage',
      instagram:
        'For this 55 ft DIY kit, price 23 lengths of 1¼ in thin-wall steel EMT, 10 ft each. Add pickup or delivery and compare with a complete frame shipped to your door. Check your kit manual first.\n\n#BackyardBaseball #DIY',
      youtube:
        'Compare a kit plus 23 local poles and pickup costs with the delivered price of the complete frame. This example uses the 55 ft Cimarron Backyard DIY parts list. Confirm your specific kit before buying. #Shorts',
    },
  },
  {
    id: 'rent',
    name: 'Rent or build?',
    pick: 'youtube',
    reason: 'Answer a question families can search for when weighing practice costs.',
    title: 'Is a backyard batting cage cheaper than renting a lane?',
    captions: {
      tiktok:
        'How many paid lane sessions would a backyard cage actually replace? Count only the trips you’d skip.\n\n#BattingPractice #BaseballParents',
      instagram:
        'Compare a season of lane fees with equipment, delivery, tax, setup and upkeep at home. Leave out any membership you’d keep either way. How many trips would you really skip?\n\n#BaseballFamily #Softball',
      youtube:
        'Start with the sessions you would stop paying for. Compare the lane fees you would avoid with the full cost of the home setup and maintenance. A membership you keep paying for is still an expense. #Shorts',
    },
  },
]
