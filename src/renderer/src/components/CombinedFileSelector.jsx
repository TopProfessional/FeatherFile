import React, { useRef, useEffect } from 'react';

const CombinedFileSelector = ({ setFilePaths, setMessage, screen }) => {
    const dropAreaRef = useRef(null);

    const handleFileSelectInternal = async () => {
        const paths = await window.electronAPI.selectFiles();
        if (screen === 'Rename' && paths && paths.length > 5) {
            setMessage("You can only select up to 5 files.");
            return;
        }
        setFilePaths(paths || []);
    };

    useEffect(() => {
        const dropArea = dropAreaRef.current;

        const handleDragOver = (event) => {
            event.preventDefault();
            event.stopPropagation();
        };

        const handleDrop = (event) => {
            event.preventDefault();
            event.stopPropagation();
            
            const files = event.dataTransfer.files;
            if (screen === 'Rename' && files.length > 5) {
                setMessage("You can only drop up to 5 files.");
                return;
            }

            if (files && files.length > 0) {

                const mypaths = [];
                for (let i = 0; i < files.length; i++) {
                    
                    const ress = getPathFromFile.showFilePath(files[i])
                    mypaths.push(ress)
                }

                setFilePaths(mypaths);
            }
        };

        dropArea.addEventListener('dragover', handleDragOver);
        dropArea.addEventListener('drop', handleDrop);
        dropArea.addEventListener('click', handleFileSelectInternal);

        return () => {
            dropArea.removeEventListener('dragover', handleDragOver);
            dropArea.removeEventListener('drop', handleDrop);
            dropArea.removeEventListener('click', handleFileSelectInternal);
        };
    }, [setFilePaths, setMessage, screen]);

    return (
        <div
            ref={dropAreaRef}
            className='btn-def-style select-files-drag'
            style={{ cursor: 'pointer' }}
        >
            <div className='plus'></div>
            <p>Drag 'n' drop some files here or click to select</p>
        </div>
    );
};

export default CombinedFileSelector;