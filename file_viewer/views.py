import os
import subprocess
import platform
import json
import time
from django.shortcuts import render
from django.http import JsonResponse, HttpResponse
from django.conf import settings
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_http_methods
import requests

@ensure_csrf_cookie
def index(request):
    """Main page view with CSRF token"""
    return render(request, 'file_viewer/index.html')

def get_files(request):
    """Get list of available .txt files"""
    files = []
    
    # Get files from local directory
    local_files = []
    if os.path.exists(settings.LOCAL_FILES_DIR):
        try:
            for filename in os.listdir(settings.LOCAL_FILES_DIR):
                if filename.endswith('.txt'):
                    local_files.append(filename)
        except PermissionError:
            pass  # Handle permission errors gracefully
    
    # Add some sample files for demonstration
    sample_files = [
        'document1.txt',
        'notes.txt',
        'readme.txt',
        'instructions.txt',
        'data.txt',
        'report.txt',
        'config.txt'
    ]
    
    # Combine local files with sample files (remove duplicates)
    all_files = list(set(local_files + sample_files))
    all_files.sort()
    
    return JsonResponse({'files': all_files})

@require_http_methods(["POST"])
def check_file(request):
    """Check if file exists locally and open it"""
    try:
        # Parse JSON data
        if request.content_type == 'application/json':
            data = json.loads(request.body)
        else:
            return JsonResponse({'error': 'Content-Type must be application/json'}, status=400)
        
        filename = data.get('filename')
        
        if not filename:
            return JsonResponse({'error': 'No filename provided'}, status=400)
        
        # Validate filename
        if not filename.endswith('.txt'):
            return JsonResponse({'error': 'Only .txt files are allowed'}, status=400)
        
        # Sanitize filename to prevent path traversal
        filename = os.path.basename(filename)
        
        # Check if file exists locally
        local_path = os.path.join(settings.LOCAL_FILES_DIR, filename)
        
        # Add a small delay to simulate real file checking
        time.sleep(0.5)
        
        if os.path.exists(local_path) and os.path.isfile(local_path):
            # File exists locally, try to open it
            success = open_file_in_notepad(local_path)
            return JsonResponse({
                'found_locally': True,
                'opened': success,
                'message': f'File "{filename}" opened in Notepad.' if success else f'File "{filename}" found but could not be opened.'
            })
        else:
            # File not found locally
            return JsonResponse({
                'found_locally': False,
                'message': f'File "{filename}" is not available locally. Would you like to download it from Google Drive?'
            })
            
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data'}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'An error occurred: {str(e)}'}, status=500)

def open_file_in_notepad(file_path):
    """Open file in system's default text editor"""
    try:
        system = platform.system()
        
        if system == 'Windows':
            # Windows - use notepad
            subprocess.Popen(['notepad.exe', file_path], shell=False)
        elif system == 'Darwin':  # macOS
            # macOS - use TextEdit
            subprocess.Popen(['open', '-a', 'TextEdit', file_path])
        else:  # Linux and other Unix-like systems
            # Try common text editors
            editors = ['gedit', 'nano', 'vim', 'kate', 'mousepad', 'leafpad']
            for editor in editors:
                try:
                    subprocess.Popen([editor, file_path])
                    break
                except FileNotFoundError:
                    continue
            else:
                # If no editor found, try default open
                try:
                    subprocess.Popen(['xdg-open', file_path])
                except FileNotFoundError:
                    return False
        
        return True
    except Exception as e:
        print(f"Error opening file: {e}")
        return False

@require_http_methods(["POST"])
def download_file(request):
    """Download file from Google Drive"""
    try:
        # Parse JSON data
        if request.content_type == 'application/json':
            data = json.loads(request.body)
        else:
            return JsonResponse({'error': 'Content-Type must be application/json'}, status=400)
        
        filename = data.get('filename')
        
        if not filename:
            return JsonResponse({'error': 'No filename provided'}, status=400)
        
        # Validate filename
        if not filename.endswith('.txt'):
            return JsonResponse({'error': 'Only .txt files are allowed'}, status=400)
        
        # Sanitize filename
        filename = os.path.basename(filename)
        
        # Add a small delay to simulate download
        time.sleep(1)
        
        # For demonstration, create a sample file content
        # In production, you would implement actual Google Drive API integration
        sample_content = generate_sample_content(filename)
        
        if sample_content:
            # Return file as download
            response = HttpResponse(sample_content, content_type='text/plain; charset=utf-8')
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            return response
        else:
            return JsonResponse({'error': 'File not found on Google Drive'}, status=404)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data'}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'Download failed: {str(e)}'}, status=500)

def generate_sample_content(filename):
    """Generate sample content for demonstration"""
    content_map = {
        'document1.txt': '''Document 1
==========

This is a sample document created for demonstration purposes.

Content:
- Important information about the project
- Key points to remember
- Contact details for further assistance

Created: 2025
Purpose: File Viewer Application Demo
''',
        'notes.txt': '''My Personal Notes
================


''',
        'readme.txt': '''README - File Viewer Application
==================================

Welcome to the File Viewer Application!

Features:
- View local text files
- Download files from Google Drive
- Cross-platform compatibility
- Secure file handling

Installation:
1. Clone the repository
2. Install dependencies
3. Configure settings
4. Run the application

Support:
For help and support, please contact our team.
''',
    
    }
    
    return content_map.get(filename, f'''Sample Content for {filename}
{'=' * (len(filename) + 17)}

This is a demonstration file generated by the File Viewer Application.

File: {filename}
Generated: Automatically
Purpose: Testing and demonstration

Content:
This file contains sample text to demonstrate the download functionality
of the File Viewer application. In a production environment, this would
be replaced with actual files stored in Google Drive.

Features Demonstrated:
- File download from cloud storage
- Proper file naming and formatting
- Cross-platform compatibility
- Secure file handling

For more information, please refer to the application documentation.
''')

def download_from_google_drive(filename):
   
    # This is a placeholder - implement actual Google Drive API calls
    try:
        # Example implementation for Google Drive API
        # You would need to:
        # 1. Set up Google Drive API credentials
        # 2. Search for the file in the specified folder
        # 3. Download the file content
        # 4. Return the content
        
        folder_id = settings.GOOGLE_DRIVE_FOLDER_ID
        
        # For demonstration, return sample content
        content = generate_sample_content(filename)
        return content
        
    except Exception as e:
        print(f"Error downloading from Google Drive: {e}")
        return None