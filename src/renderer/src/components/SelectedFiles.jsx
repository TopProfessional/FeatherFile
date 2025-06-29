import React from 'react';

const SelectedFiles = ({ filePaths, screen }) => {
    let totalFilesUploaded = filePaths.length || 0;
    return (
        <div>
            <label className='selected-files-label'>Selected files</label>

            <div className=
                {
                    screen == 'Rename' ?
                    'btn-def-style file-list-area-main' : screen == 'Resize' ?
                    'btn-def-style file-list-area-resize' :
                    'btn-def-style file-list-area-main'
                }
            >

                {filePaths.length > 0 && (
                    <ul
                        className='selected-files-list'
                    >
                        {filePaths.map((filePath, index) => (
                            (index + 1) % 2 == 0
                                ?
                                <li className='single-file-displayed dispalyed-file-color-1'
                                    key={index}>{path.basename(filePath)}
                                </li>
                                :
                                <li className='single-file-displayed dispalyed-file-color-2'
                                    key={index}>{path.basename(filePath)}
                                </li>
                        ))}
                    </ul>
                )}
            </div>
            <div className='total-files-selected'>total files:{totalFilesUploaded}</div>
        </div >
    );
};

export default SelectedFiles;